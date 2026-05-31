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

## Instalación

### 1. Requisitos
- Python 3.11+
- Una aplicación de Discord con un bot token ([Discord Developer Portal](https://discord.com/developers/applications))

### 2. Clonar e instalar dependencias

```bash
git clone https://github.com/franx-02/discord-sports-tracker.git
cd discord-sports-tracker
python -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Configurar el token

```bash
cp .env.example .env
# Edita .env y pega tu DISCORD_TOKEN
```

### 4. Ejecutar el bot

```bash
python bot.py
```

## Crear el bot en Discord

1. Ve a [discord.com/developers/applications](https://discord.com/developers/applications) y crea una aplicación.
2. En **Bot**, activa **Message Content Intent** (aunque no es estrictamente necesario para slash commands).
3. En **OAuth2 → URL Generator**, marca `bot` + `applications.commands` y los permisos `Send Messages`, `Embed Links`.
4. Abre el enlace generado para invitar el bot a tu servidor.
5. Copia el token desde **Bot → Reset Token** y pégalo en `.env`.

## Deportes con autocompletado

El campo `deporte` del comando `/registrar` muestra sugerencias automáticas:

⚽ Fútbol · 🏀 Baloncesto · 🎾 Tenis · 🏊 Natación · 🏃 Correr · 🚴 Ciclismo · 🏋️ Gimnasio · 🧘 Yoga · 🥊 Boxeo · 🏐 Voleibol · ⛳ Golf · ⛷️ Ski · 🥾 Senderismo · 🏓 Padel · 🧗 Escalada · 🏄 Surf · 🤸 Pilates · 🥋 Artes Marciales

## Formatos de fecha aceptados

- `YYYY-MM-DD` → `2025-05-16`
- `DD/MM/YYYY` → `16/05/2025`
- `hoy` / `ayer`

## Estructura del proyecto

```
discord-sports-tracker/
├── bot.py          # Bot principal y todos los slash commands
├── database.py     # Operaciones SQLite (actividades, estadísticas, racha)
├── requirements.txt
├── .env.example
├── .gitignore
└── README.md
```

## Base de datos

SQLite local (`sports_tracker.db`). Esquema:

```sql
CREATE TABLE activities (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     TEXT NOT NULL,       -- Discord user ID
    date        TEXT NOT NULL,       -- YYYY-MM-DD
    sport_type  TEXT NOT NULL,
    description TEXT,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

Cada usuario tiene su historial aislado por `user_id`.
