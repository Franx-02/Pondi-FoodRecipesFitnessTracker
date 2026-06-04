# 🏋️ Discord Sports Tracker Bot

Bot de Discord para registrar actividades deportivas diarias y visualizar un calendario con tu historial de entrenamiento.

## Funcionalidades

| Comando | Descripción |
|---|---|
| `/registrar` | Registra una actividad deportiva |
| `/calendario` | Calendario mensual con actividades marcadas + botones de navegación |
| `/dia` | Detalle de todos los entrenamientos de un día |
| `/estadisticas` | Total de actividades, días activos, deportes favoritos y racha |
| `/borrar` | Elimina una actividad por su ID |
| `/ayuda` | Lista de comandos |

### Calendario visual

```
 Lu  Ma  Mi  Ju  Vi  Sá  Do
  1   2   3   4   5   6   7
  8   9  10  11  12  13  14
 15 [16] 17  18 [19] 20  21
[22] 23  24  25  26 [27] 28
 29  30  31
```

Los días con actividades aparecen entre corchetes `[X]`. Usa los botones ◀ / ▶ para navegar entre meses.

---

## Deploy en Railway (recomendado)

La forma más fácil de tenerlo corriendo 24/7 sin necesidad de un ordenador encendido.

### 1. Crear la aplicación de Discord

1. Ve a [discord.com/developers/applications](https://discord.com/developers/applications) → **New Application**.
2. En **Bot** → **Reset Token** → copia el token (guárdalo, solo se ve una vez).
3. En **Bot**, activa **Message Content Intent**.
4. En **OAuth2 → URL Generator**: marca `bot` + `applications.commands` y los permisos `Send Messages` y `Embed Links`.
5. Abre el enlace generado para invitar el bot a tu servidor.

### 2. Desplegar en Railway

1. Ve a [railway.app](https://railway.app) → **New Project → Deploy from GitHub repo**.
2. Conecta tu cuenta de GitHub y selecciona este repositorio.
3. Railway detecta automáticamente Python e instala las dependencias.
4. Ve a **Variables** y añade:

   | Variable | Valor |
   |---|---|
   | `DISCORD_TOKEN` | el token que copiaste en el paso 1 |

5. Railway lanza el bot automáticamente. Cada push al repo redespliega solo.

> Todo esto se puede hacer desde el **móvil** en el navegador.

### Persistencia de datos en Railway

Railway tiene sistema de archivos efímero: si el servicio se reinicia, el `.db` se pierde.
Para datos permanentes, añade un **Volume** desde el panel de Railway:

1. En tu servicio → **Volumes** → **Add Volume** → mount path: `/data`
2. Añade la variable de entorno `DB_PATH=/data/sports_tracker.db`

Con esto los datos sobreviven reinicios y redeployments.

---

## Instalación local

```bash
git clone https://github.com/franx-02/workout-tracker-bot.git
cd workout-tracker-bot
python -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # Edita .env con tu DISCORD_TOKEN
python bot.py
```

---

## Deportes con autocompletado

El campo `deporte` del comando `/registrar` muestra sugerencias automáticas:

⚽ Fútbol · 🏀 Baloncesto · 🎾 Tenis · 🏊 Natación · 🏃 Correr · 🚴 Ciclismo · 🏋️ Gimnasio · 🧘 Yoga · 🥊 Boxeo · 🏐 Voleibol · ⛳ Golf · ⛷️ Ski · 🥾 Senderismo · 🏓 Padel · 🧗 Escalada · 🏄 Surf · 🤸 Pilates · 🥋 Artes Marciales

## Formatos de fecha aceptados

- `YYYY-MM-DD` → `2025-05-16`
- `DD/MM/YYYY` → `16/05/2025`
- `hoy` / `ayer`

## Estructura del proyecto

```
workout-tracker-bot/
├── bot.py            # Bot principal y todos los slash commands
├── database.py       # SQLite: actividades, estadísticas, racha
├── Procfile          # Para Railway/Heroku
├── railway.toml      # Configuración de Railway
├── .python-version   # Python 3.11
├── requirements.txt
├── .env.example
├── .gitignore
└── README.md
```

## Base de datos

SQLite (`sports_tracker.db` por defecto, configurable con `DB_PATH`). Esquema:

```sql
CREATE TABLE activities (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     TEXT NOT NULL,       -- Discord user ID (cada usuario aislado)
    date        TEXT NOT NULL,       -- YYYY-MM-DD
    sport_type  TEXT NOT NULL,
    description TEXT,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```
