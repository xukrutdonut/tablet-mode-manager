/* prefs.js
 *
 * Tablet Mode Manager Preferences
 * Configuración de preferencias para el gestor de modo tableta
 */

import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences, gettext as _} from 'resource:///org/gnome/shell/extensions/extension.js';

export default class TabletModeManagerPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        
        // Crear página principal
        const page = new Adw.PreferencesPage({
            title: _('General'),
            icon_name: 'tablet-symbolic',
        });
        window.add(page);
        
        // Grupo de configuración básica
        const basicGroup = new Adw.PreferencesGroup({
            title: _('Configuración Básica'),
            description: _('Configuraciones principales del modo tableta'),
        });
        page.add(basicGroup);
        
        // Switch para modo tableta
        const tabletModeRow = new Adw.SwitchRow({
            title: _('Modo Tableta'),
            subtitle: _('Habilitar características del modo tableta al iniciar'),
        });
        tabletModeRow.set_active(settings.get_boolean('tablet-mode-enabled'));
        tabletModeRow.connect('notify::active', (widget) => {
            settings.set_boolean('tablet-mode-enabled', widget.active);
        });
        basicGroup.add(tabletModeRow);
        
        // Switch para rotación automática
        const autoRotationRow = new Adw.SwitchRow({
            title: _('Rotación Automática'),
            subtitle: _('Rotar automáticamente la pantalla según la orientación'),
        });
        autoRotationRow.set_active(settings.get_boolean('auto-rotation-enabled'));
        autoRotationRow.connect('notify::active', (widget) => {
            settings.set_boolean('auto-rotation-enabled', widget.active);
        });
        basicGroup.add(autoRotationRow);
        
        // Switch para teclado virtual
        const keyboardRow = new Adw.SwitchRow({
            title: _('Teclado Virtual'),
            subtitle: _('Habilitar teclado en pantalla automáticamente'),
        });
        keyboardRow.set_active(settings.get_boolean('virtual-keyboard-enabled'));
        keyboardRow.connect('notify::active', (widget) => {
            settings.set_boolean('virtual-keyboard-enabled', widget.active);
        });
        basicGroup.add(keyboardRow);
        
        // Grupo de configuración avanzada
        const advancedGroup = new Adw.PreferencesGroup({
            title: _('Configuración Avanzada'),
            description: _('Ajustes más específicos del comportamiento'),
        });
        page.add(advancedGroup);
        
        // Spinner para sensibilidad táctil
        const sensitivityRow = new Adw.SpinRow({
            title: _('Sensibilidad Táctil'),
            subtitle: _('Nivel de sensibilidad del touchscreen (1-10)'),
        });
        const adjustment = new Gtk.Adjustment({
            lower: 1,
            upper: 10,
            step_increment: 1,
            page_increment: 1,
            value: settings.get_int('sensitivity-level')
        });
        sensitivityRow.set_adjustment(adjustment);
        sensitivityRow.connect('notify::value', (widget) => {
            settings.set_int('sensitivity-level', widget.value);
        });
        advancedGroup.add(sensitivityRow);
        
        // Switch para bloqueo de rotación
        const rotationLockRow = new Adw.SwitchRow({
            title: _('Bloquear Rotación'),
            subtitle: _('Mantener orientación fija independiente del sensor'),
        });
        rotationLockRow.set_active(settings.get_boolean('rotation-lock'));
        rotationLockRow.connect('notify::active', (widget) => {
            settings.set_boolean('rotation-lock', widget.active);
            orientationRow.set_sensitive(widget.active);
        });
        advancedGroup.add(rotationLockRow);
        
        // ComboRow para orientación preferida
        const orientationRow = new Adw.ComboRow({
            title: _('Orientación Preferida'),
            subtitle: _('Orientación cuando la rotación está bloqueada'),
        });
        
        const orientationModel = new Gtk.StringList();
        orientationModel.append(_('Horizontal (Normal)'));
        orientationModel.append(_('Vertical (Izquierda)'));
        orientationModel.append(_('Horizontal Invertida'));
        orientationModel.append(_('Vertical (Derecha)'));
        
        orientationRow.set_model(orientationModel);
        
        const currentOrientation = settings.get_string('preferred-orientation');
        const orientationMap = {
            'landscape': 0,
            'portrait': 1,
            'inverted': 2,
            'right': 3
        };
        orientationRow.set_selected(orientationMap[currentOrientation] || 0);
        
        orientationRow.connect('notify::selected', (widget) => {
            const orientationValues = ['landscape', 'portrait', 'inverted', 'right'];
            settings.set_string('preferred-orientation', orientationValues[widget.selected]);
        });
        
        orientationRow.set_sensitive(settings.get_boolean('rotation-lock'));
        advancedGroup.add(orientationRow);
        
        // Grupo de información
        const infoGroup = new Adw.PreferencesGroup({
            title: _('Información'),
            description: _('Estado del sistema y herramientas'),
        });
        page.add(infoGroup);
        
        // Botón para abrir configuración de GNOME
        const gnomeSettingsRow = new Adw.ActionRow({
            title: _('Configuración de GNOME'),
            subtitle: _('Abrir configuración de pantalla y dispositivos'),
        });
        
        const gnomeSettingsButton = new Gtk.Button({
            icon_name: 'preferences-system-symbolic',
            valign: Gtk.Align.CENTER,
        });
        gnomeSettingsButton.connect('clicked', () => {
            try {
                Gio.Subprocess.new(['gnome-control-center', 'display'], Gio.SubprocessFlags.NONE);
            } catch (e) {
                console.log('Error opening GNOME settings:', e);
            }
        });
        gnomeSettingsRow.add_suffix(gnomeSettingsButton);
        infoGroup.add(gnomeSettingsRow);
        
        // Botón para ejecutar diagnósticos
        const diagnosticsRow = new Adw.ActionRow({
            title: _('Diagnósticos'),
            subtitle: _('Verificar estado de sensores y configuración'),
        });
        
        const diagnosticsButton = new Gtk.Button({
            icon_name: 'utilities-system-monitor-symbolic',
            valign: Gtk.Align.CENTER,
        });
        diagnosticsButton.connect('clicked', () => {
            try {
                Gio.Subprocess.new([
                    'gnome-terminal', '--', 'bash', '-c',
                    '/home/arkantu/gnome_tablet_mode.sh status; echo "Presiona Enter para continuar..."; read'
                ], Gio.SubprocessFlags.NONE);
            } catch (e) {
                console.log('Error opening diagnostics:', e);
            }
        });
        diagnosticsRow.add_suffix(diagnosticsButton);
        infoGroup.add(diagnosticsRow);
        
        // Botón para calibración
        const calibrationRow = new Adw.ActionRow({
            title: _('Calibración'),
            subtitle: _('Ejecutar scripts de configuración y calibración'),
        });
        
        const calibrationButton = new Gtk.Button({
            icon_name: 'applications-engineering-symbolic',
            valign: Gtk.Align.CENTER,
        });
        calibrationButton.connect('clicked', () => {
            try {
                Gio.Subprocess.new([
                    'gnome-terminal', '--', 'bash', '-c',
                    '/home/arkantu/gnome_tablet_mode.sh install; echo "Configuración completada. Presiona Enter..."; read'
                ], Gio.SubprocessFlags.NONE);
            } catch (e) {
                console.log('Error opening calibration:', e);
            }
        });
        calibrationRow.add_suffix(calibrationButton);
        infoGroup.add(calibrationRow);
    }
}