/* extension.js
 *
 * Tablet Mode Manager Extension
 * Control y configuración del modo tableta para Surface
 */

import GObject from 'gi://GObject';
import St from 'gi://St';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Clutter from 'gi://Clutter';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import {Extension, gettext as _} from 'resource:///org/gnome/shell/extensions/extension.js';

const TabletModeIndicator = GObject.registerClass(
class TabletModeIndicator extends PanelMenu.Button {
    _init(settings) {
        super._init(0.0, _('Tablet Mode Manager'));
        
        this._settings = settings;
        this._isTabletMode = false;
        this._autoRotationEnabled = false;
        this._virtualKeyboardEnabled = false;
        
        // Icono en el panel
        this._icon = new St.Icon({
            icon_name: 'computer-symbolic',
            style_class: 'system-status-icon',
        });
        this.add_child(this._icon);
        
        this._buildMenu();
        this._updateStatus();
        this._connectSignals();
        
        // Actualizar cada 10 segundos
        this._timeoutId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 10, () => {
            this._updateStatus();
            return GLib.SOURCE_CONTINUE;
        });
    }
    
    _buildMenu() {
        // Modo tableta toggle
        this._tabletModeItem = new PopupMenu.PopupSwitchMenuItem(_('Modo Tableta'), false);
        this._tabletModeItem.connect('toggled', (item, state) => {
            this._toggleTabletMode(state);
        });
        this.menu.addMenuItem(this._tabletModeItem);
        
        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        
        // Estado actual
        this._statusItem = new PopupMenu.PopupMenuItem(_('Estado: Verificando...'), {
            reactive: false,
        });
        this.menu.addMenuItem(this._statusItem);
        
        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        
        // Rotación automática
        this._autoRotationItem = new PopupMenu.PopupSwitchMenuItem(_('Rotación Automática'), false);
        this._autoRotationItem.connect('toggled', (item, state) => {
            this._toggleAutoRotation(state);
        });
        this.menu.addMenuItem(this._autoRotationItem);
        
        // Teclado virtual
        this._virtualKeyboardItem = new PopupMenu.PopupSwitchMenuItem(_('Teclado Virtual'), false);
        this._virtualKeyboardItem.connect('toggled', (item, state) => {
            this._toggleVirtualKeyboard(state);
        });
        this.menu.addMenuItem(this._virtualKeyboardItem);
        
        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        
        // Rotación manual (solo en X11)
        let rotationSubmenu = new PopupMenu.PopupSubMenuMenuItem(_('Rotación Manual'));
        
        let orientations = [
            { name: _('Normal'), value: 'normal' },
            { name: _('Izquierda'), value: 'left' },
            { name: _('Derecha'), value: 'right' },
            { name: _('Invertida'), value: 'inverted' }
        ];
        
        orientations.forEach(orientation => {
            let item = new PopupMenu.PopupMenuItem(orientation.name);
            item.connect('activate', () => {
                this._rotateScreen(orientation.value);
            });
            rotationSubmenu.menu.addMenuItem(item);
        });
        this.menu.addMenuItem(rotationSubmenu);
        
        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        
        // Calibrar sensores
        let calibrateItem = new PopupMenu.PopupMenuItem(_('Calibrar Sensores'));
        calibrateItem.connect('activate', () => {
            this._calibrateSensors();
        });
        this.menu.addMenuItem(calibrateItem);
        
        // Configuración avanzada
        let configItem = new PopupMenu.PopupMenuItem(_('Configuración Avanzada'));
        configItem.connect('activate', () => {
            this._openAdvancedConfig();
        });
        this.menu.addMenuItem(configItem);
        
        // Abrir teclado en pantalla
        let showKeyboardItem = new PopupMenu.PopupMenuItem(_('Mostrar Teclado'));
        showKeyboardItem.connect('activate', () => {
            this._showOnScreenKeyboard();
        });
        this.menu.addMenuItem(showKeyboardItem);
    }
    
    _connectSignals() {
        // Detectar cambios en orientación del sensor
        try {
            this._sensorProc = null;
            this._startSensorMonitoring();
        } catch (e) {
            console.log('Error starting sensor monitoring:', e);
        }
    }
    
    _startSensorMonitoring() {
        try {
            // Verificar si monitor-sensor está disponible
            let proc = Gio.Subprocess.new(
                ['which', 'monitor-sensor'],
                Gio.SubprocessFlags.STDOUT_PIPE
            );
            
            proc.wait_async(null, (source, result) => {
                try {
                    let success = source.wait_finish(result);
                    if (success && this._autoRotationEnabled) {
                        this._startMonitorSensor();
                    }
                } catch (e) {
                    console.log('monitor-sensor not available');
                }
            });
        } catch (e) {
            console.log('Error checking monitor-sensor:', e);
        }
    }
    
    _startMonitorSensor() {
        if (this._sensorProc) {
            return; // Ya está corriendo
        }
        
        try {
            this._sensorProc = Gio.Subprocess.new(
                ['monitor-sensor'],
                Gio.SubprocessFlags.STDOUT_PIPE
            );
            
            let stdout = this._sensorProc.get_stdout_pipe();
            let dataStream = Gio.DataInputStream.new(stdout);
            
            this._readSensorOutput(dataStream);
        } catch (e) {
            console.log('Error starting monitor-sensor:', e);
        }
    }
    
    _readSensorOutput(dataStream) {
        dataStream.read_line_async(GLib.PRIORITY_DEFAULT, null, (source, result) => {
            try {
                let [line] = source.read_line_finish_utf8(result);
                if (line && this._autoRotationEnabled) {
                    this._processSensorData(line.trim());
                }
                
                if (this._sensorProc && !this._sensorProc.get_if_exited()) {
                    this._readSensorOutput(dataStream);
                }
            } catch (e) {
                console.log('Error reading sensor output:', e);
            }
        });
    }
    
    _processSensorData(line) {
        // Procesar datos del sensor de orientación
        if (line.includes('normal')) {
            this._rotateScreen('normal');
        } else if (line.includes('left-up')) {
            this._rotateScreen('left');
        } else if (line.includes('right-up')) {
            this._rotateScreen('right');
        } else if (line.includes('bottom-up')) {
            this._rotateScreen('inverted');
        }
    }
    
    _updateStatus() {
        // Actualizar estado del modo tableta
        this._checkTabletSensors();
        this._checkCurrentSettings();
        this._updateIcon();
    }
    
    _checkTabletSensors() {
        try {
            let proc = Gio.Subprocess.new(
                ['ls', '/sys/bus/iio/devices/'],
                Gio.SubprocessFlags.STDOUT_PIPE
            );
            
            proc.communicate_utf8_async(null, null, (source, result) => {
                try {
                    let [, stdout] = source.communicate_utf8_finish(result);
                    let sensorsFound = stdout.split('\n').filter(line => 
                        line.includes('iio:device')).length > 0;
                    
                    if (sensorsFound) {
                        this._statusItem.label.text = _('✅ Sensores detectados');
                    } else {
                        this._statusItem.label.text = _('⚠️ Sin sensores de orientación');
                    }
                } catch (e) {
                    this._statusItem.label.text = _('❓ Estado desconocido');
                }
            });
        } catch (e) {
            this._statusItem.label.text = _('❌ Error verificando sensores');
        }
    }
    
    _checkCurrentSettings() {
        // Verificar configuraciones actuales
        try {
            let settings = Gio.Settings.new('org.gnome.desktop.a11y.applications');
            this._virtualKeyboardEnabled = settings.get_boolean('screen-keyboard-enabled');
            this._virtualKeyboardItem.setToggleState(this._virtualKeyboardEnabled);
        } catch (e) {
            console.log('Error checking keyboard settings:', e);
        }
    }
    
    _updateIcon() {
        if (this._isTabletMode) {
            this._icon.icon_name = 'tablet-symbolic';
        } else {
            this._icon.icon_name = 'computer-symbolic';
        }
    }
    
    _toggleTabletMode(enabled) {
        this._isTabletMode = enabled;
        
        if (enabled) {
            this._enableTabletMode();
            Main.notify(_('Tablet Mode Manager'), _('Modo tableta activado'));
        } else {
            this._disableTabletMode();
            Main.notify(_('Tablet Mode Manager'), _('Modo tableta desactivado'));
        }
        
        this._updateIcon();
        this._settings.set_boolean('tablet-mode-enabled', enabled);
    }
    
    _enableTabletMode() {
        // Habilitar características del modo tableta
        this._toggleVirtualKeyboard(true);
        this._toggleAutoRotation(true);
        this._executeCommand(['/home/arkantu/gnome_tablet_mode.sh', 'gestures']);
    }
    
    _disableTabletMode() {
        // Deshabilitar características del modo tableta
        this._toggleAutoRotation(false);
        // Mantener teclado virtual si el usuario lo prefiere
    }
    
    _toggleAutoRotation(enabled) {
        this._autoRotationEnabled = enabled;
        this._autoRotationItem.setToggleState(enabled);
        
        if (enabled) {
            this._executeCommand(['/home/arkantu/gnome_tablet_mode.sh', 'auto-rotation']);
            this._startSensorMonitoring();
            Main.notify(_('Tablet Mode Manager'), _('Rotación automática habilitada'));
        } else {
            this._stopSensorMonitoring();
            Main.notify(_('Tablet Mode Manager'), _('Rotación automática deshabilitada'));
        }
        
        this._settings.set_boolean('auto-rotation-enabled', enabled);
    }
    
    _toggleVirtualKeyboard(enabled) {
        this._virtualKeyboardEnabled = enabled;
        this._virtualKeyboardItem.setToggleState(enabled);
        
        try {
            let settings = Gio.Settings.new('org.gnome.desktop.a11y.applications');
            settings.set_boolean('screen-keyboard-enabled', enabled);
            
            if (enabled) {
                Main.notify(_('Tablet Mode Manager'), _('Teclado virtual habilitado'));
            } else {
                Main.notify(_('Tablet Mode Manager'), _('Teclado virtual deshabilitado'));
            }
        } catch (e) {
            Main.notify(_('Tablet Mode Manager'), _('Error configurando teclado virtual'));
        }
        
        this._settings.set_boolean('virtual-keyboard-enabled', enabled);
    }
    
    _rotateScreen(orientation) {
        // Verificar si estamos en Wayland o X11
        let sessionType = GLib.getenv('XDG_SESSION_TYPE');
        
        if (sessionType === 'wayland') {
            Main.notify(_('Tablet Mode Manager'), 
                       _('Rotación manual no disponible en Wayland.\nUsa Configuración > Pantallas'));
            return;
        }
        
        this._executeCommand(['/home/arkantu/toggle_tablet_mode.sh', orientation]);
        Main.notify(_('Tablet Mode Manager'), 
                   _(`Pantalla rotada a: ${orientation}`));
    }
    
    _calibrateSensors() {
        this._executeCommand(['/home/arkantu/gnome_tablet_mode.sh', 'status']);
        Main.notify(_('Tablet Mode Manager'), _('Verificando estado de sensores...'));
    }
    
    _openAdvancedConfig() {
        try {
            Gio.Subprocess.new(
                ['gnome-terminal', '--', 'bash', '-c', 
                 '/home/arkantu/gnome_tablet_mode.sh status; echo "Presiona Enter para continuar..."; read'],
                Gio.SubprocessFlags.NONE
            );
        } catch (e) {
            Main.notify(_('Tablet Mode Manager'), 
                       _('Error abriendo configuración avanzada'));
        }
    }
    
    _showOnScreenKeyboard() {
        try {
            // Intentar mostrar el teclado en pantalla
            Gio.Subprocess.new(['onboard'], Gio.SubprocessFlags.NONE);
        } catch (e) {
            try {
                // Fallback al teclado de GNOME
                let keyboard = Main.keyboard;
                if (keyboard) {
                    keyboard.show();
                } else {
                    Main.notify(_('Tablet Mode Manager'), 
                               _('Habilita el teclado virtual en configuración'));
                }
            } catch (e2) {
                Main.notify(_('Tablet Mode Manager'), 
                           _('Error mostrando teclado en pantalla'));
            }
        }
    }
    
    _executeCommand(command) {
        try {
            let proc = Gio.Subprocess.new(
                command,
                Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE
            );
            
            proc.wait_async(null, (source, result) => {
                try {
                    source.wait_finish(result);
                } catch (e) {
                    console.log('Error executing command:', e);
                }
            });
        } catch (e) {
            console.log('Error creating subprocess:', e);
        }
    }
    
    _stopSensorMonitoring() {
        if (this._sensorProc) {
            try {
                this._sensorProc.force_exit();
                this._sensorProc = null;
            } catch (e) {
                console.log('Error stopping sensor monitoring:', e);
            }
        }
    }
    
    destroy() {
        if (this._timeoutId) {
            GLib.source_remove(this._timeoutId);
            this._timeoutId = null;
        }
        
        this._stopSensorMonitoring();
        
        super.destroy();
    }
});

export default class TabletModeManagerExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._indicator = new TabletModeIndicator(this._settings);
        Main.panel.addToStatusArea(this.uuid, this._indicator);
        
        // Restaurar estado previo
        let tabletModeEnabled = this._settings.get_boolean('tablet-mode-enabled');
        let autoRotationEnabled = this._settings.get_boolean('auto-rotation-enabled');
        
        if (tabletModeEnabled) {
            this._indicator._toggleTabletMode(true);
        }
        if (autoRotationEnabled) {
            this._indicator._toggleAutoRotation(true);
        }
    }

    disable() {
        if (this._indicator) {
            this._indicator.destroy();
            this._indicator = null;
        }
        this._settings = null;
    }
}