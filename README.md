# Tablet Mode Manager Extension

Extensión de GNOME Shell para gestionar el modo tableta en dispositivos Surface y otros convertibles.

## Características

### 🎯 Control Principal
- **Modo Tableta ON/OFF**: Toggle principal para activar/desactivar todas las características
- **Indicador visual**: Icono en panel que cambia entre laptop y tablet
- **Estado en tiempo real**: Monitoreo continuo de sensores y configuración

### 🔄 Rotación de Pantalla
- **Rotación automática**: Basada en sensores de orientación
- **Rotación manual**: Para sistemas X11 (4 orientaciones)
- **Bloqueo de rotación**: Fijar orientación preferida
- **Compatibilidad Wayland**: Detección automática del entorno

### ⌨️ Teclado Virtual
- **Auto-habilitación**: Se activa con el modo tableta
- **Control manual**: Toggle independiente
- **Teclado en pantalla**: Botón directo para mostrar
- **Múltiples backends**: onboard, GNOME keyboard

### 🎛️ Configuración
- **Sensibilidad táctil**: 10 niveles ajustables
- **Gestos táctiles**: Configuración automática
- **Preferencias persistentes**: Mantiene configuración entre reinicios
- **Configuración avanzada**: Acceso a scripts personalizados

### 🔧 Herramientas
- **Calibración de sensores**: Verificación y ajuste
- **Diagnósticos**: Estado detallado del sistema
- **Integración con scripts**: Usa scripts existentes del sistema
- **Notificaciones**: Feedback visual de todas las acciones

## Uso

### Panel Superior
1. Click en el icono de tablet/laptop en el panel superior
2. Menu desplegable con todas las opciones
3. Toggles para activar/desactivar características

### Configuración
1. Extensiones → Tablet Mode Manager → Configuración
2. Ajustar preferencias y comportamiento
3. Botones para herramientas de diagnóstico

### Modo Automático
- Al activar "Modo Tableta" se habilitan automáticamente:
  - Rotación automática
  - Teclado virtual
  - Gestos táctiles optimizados

## Compatibilidad

- **GNOME Shell**: 45, 46+
- **Sistemas**: X11 y Wayland
- **Hardware**: Surface Pro/Book, convertibles con sensores IIO
- **Dependencias**: iio-sensor-proxy, monitor-sensor (opcional)

## Scripts Utilizados

La extensión integra con scripts existentes:
- `/home/arkantu/gnome_tablet_mode.sh` - Configuración principal
- `/home/arkantu/toggle_tablet_mode.sh` - Rotación manual
- `/home/arkantu/configure_tablet_mode.sh` - Configuración avanzada

## Instalación

La extensión se instala automáticamente en:
`~/.local/share/gnome-shell/extensions/tablet-mode-manager@arkantu.local/`

Para reiniciar GNOME Shell: Alt+F2 → escribir "r" → Enter

## Autostart

Se crea automáticamente entrada en autostart para garantizar que la extensión se cargue en cada inicio del sistema.