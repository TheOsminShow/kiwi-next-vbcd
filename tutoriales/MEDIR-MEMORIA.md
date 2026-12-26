# Medir cuánta memoria usa Kiwi NXT

Para comparar una versión con otra (por ejemplo, antes y después de un cambio) en tu propio teléfono. Toma unos 15 minutos por versión y no necesitas PC. Con una PC sale más exacto: mira la sección 6.

## 1. Activar las opciones de desarrollador (una sola vez)

1. **Ajustes** > **Acerca del teléfono** > **Información de software**.
2. Toca **Número de compilación** 7 veces (en Xiaomi y Redmi: **Versión de MIUI** o **Versión de HyperOS**).
3. Aparece **Opciones de desarrollador** al final de Ajustes.

## 2. Usar Kiwi NXT siempre igual

Para que la comparación sirva, repite lo mismo con cada versión:

1. Cierra Kiwi NXT desde las apps recientes.
2. Ábrelo y carga las mismas 5 páginas en 5 pestañas (por ejemplo: un periódico, YouTube, Wikipedia, una tienda y tu correo).
3. Úsalo así unos 10 minutos.

## 3. Ver la memoria

1. **Ajustes** > **Opciones de desarrollador** > **Memoria**.
2. Elige el periodo más corto (3 horas).
3. Toca **Memoria usada por las apps** y busca **Kiwi NXT**. Anota el **promedio** y el **máximo**.

En algunos teléfonos está en **Opciones de desarrollador** > **Servicios en ejecución**: ahí sale la memoria de Kiwi NXT y la de sus procesos (cada pestaña o sitio aislado usa uno).

## 4. Ver cuántos procesos usa

Escribe `chrome://process-internals` en la barra. Dice el modo de aislamiento de sitios y cuántos procesos hay. Menos procesos casi siempre es menos memoria.

## 5. Comparar Ligero con Completo

1. En Kiwi NXT: **Ajustes** > **Rendimiento y batería** > **Uso del teléfono**. Elige **Ligero** y reinicia el navegador.
2. Haz los pasos 2 y 3 de esta guía. En cada pestaña abre 3 enlaces seguidos y regresa con el botón de atrás: ahí es donde se nota.
3. Cambia a **Completo**, reinicia y repite igual.
4. Anota los dos promedios y si las páginas anteriores volvían al instante.

## 6. Con una PC (más exacto)

Activa **Depuración por USB** en las opciones de desarrollador, conecta el teléfono e instala las [herramientas de Android](https://developer.android.com/tools/releases/platform-tools).

Memoria de todos los procesos de Kiwi NXT, con tus 5 pestañas abiertas. Suma los renglones **TOTAL PSS**:

```bash
adb shell dumpsys meminfo --package org.kiwinext.browser
```

Cuánto tarda en abrir desde cero. Primero lo cierras:

```bash
adb shell am force-stop org.kiwinext.browser
```

Luego lo abres y anotas **TotalTime**, en milisegundos. Repite los dos comandos 5 veces y quédate con el valor de en medio:

```bash
adb shell am start -W -n org.kiwinext.browser/com.google.android.apps.chrome.Main
```

## Qué cambia la memoria en Kiwi NXT

| Ajuste | Dónde | Efecto |
|---|---|---|
| Uso del teléfono | Ajustes > Rendimiento y batería | **Ligero** de fábrica: deja 2 páginas por pestaña listas para volver al instante. **Completo** deja 6 y un proceso listo para la siguiente página, así que usa más |
| Aislamiento estricto de sitios | `chrome://flags#enable-site-per-process` | Apagado de fábrica, como en Chrome para Android: solo se aíslan los sitios donde escribes una contraseña o inicias sesión. Encenderlo protege más contra ataques tipo Spectre y gasta más memoria (Google calcula 10 a 13 % contra 3 a 5 %) |
| uBlock Origin | Viene instalado | Las páginas sin anuncios ni rastreadores cargan menos cosas y usan menos memoria. Él mismo usa algo de memoria por sus listas |
| Lista de phishing de uBlock | Panel de uBlock > ⚙ > Listas de filtros | Apagada de fábrica porque es grande. Encenderla protege más y usa más memoria |
| Precargar páginas | Ajustes > Privacidad | Apagado de fábrica: no gasta datos ni memoria en páginas que tal vez no abras |

Si mides algo, compártelo en un issue: así se puede comparar entre teléfonos.
