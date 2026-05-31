import os
import calendar
from datetime import date, datetime, timedelta
from typing import Optional

import discord
from discord import app_commands
from discord.ext import commands
from dotenv import load_dotenv

import database as db

load_dotenv()

# ── Sport emoji map ────────────────────────────────────────────────────────────

SPORT_EMOJIS: dict[str, str] = {
    "fútbol": "⚽", "futbol": "⚽", "soccer": "⚽", "football": "⚽",
    "baloncesto": "🏀", "basketball": "🏀", "basket": "🏀",
    "tenis": "🎾", "tennis": "🎾",
    "natación": "🏊", "natacion": "🏊", "swimming": "🏊", "piscina": "🏊",
    "correr": "🏃", "running": "🏃", "carrera": "🏃", "jogging": "🏃",
    "ciclismo": "🚴", "cycling": "🚴", "bicicleta": "🚴", "bici": "🚴",
    "gimnasio": "🏋️", "gym": "🏋️", "pesas": "🏋️", "crossfit": "🏋️",
    "yoga": "🧘",
    "boxeo": "🥊", "boxing": "🥊",
    "voleibol": "🏐", "volleyball": "🏐", "voley": "🏐",
    "golf": "⛳",
    "ski": "⛷️", "skiing": "⛷️", "esqui": "⛷️",
    "senderismo": "🥾", "hiking": "🥾", "montaña": "🥾",
    "padel": "🏓", "pádel": "🏓",
    "escalada": "🧗", "climbing": "🧗",
    "surf": "🏄",
    "pilates": "🤸",
    "karate": "🥋", "judo": "🥋", "taekwondo": "🥋", "artes marciales": "🥋",
}

MONTHS_ES = [
    "", "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
]

SPORTS_LIST = sorted(SPORT_EMOJIS.keys())


def sport_emoji(sport: str) -> str:
    return SPORT_EMOJIS.get(sport.lower().strip(), "💪")


# ── Date parsing ───────────────────────────────────────────────────────────────

def parse_date(raw: str) -> Optional[date]:
    s = raw.strip().lower()
    today = date.today()
    if s in ("hoy", "today"):
        return today
    if s in ("ayer", "yesterday"):
        return today - timedelta(days=1)
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%d/%m/%y", "%d.%m.%Y"):
        try:
            return datetime.strptime(raw.strip(), fmt).date()
        except ValueError:
            continue
    return None


# ── Calendar rendering ─────────────────────────────────────────────────────────

def _calendar_text(year: int, month: int, active_days: set[int]) -> str:
    header = "".join(f" {d} " for d in ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"])
    rows = [header]
    for week in calendar.monthcalendar(year, month):
        row = ""
        for day in week:
            if day == 0:
                row += "    "
            elif day in active_days:
                row += f"[{day:2d}]"
            else:
                row += f" {day:2d} "
        rows.append(row)
    return "\n".join(rows)


def build_calendar_embed(year: int, month: int, activities: list) -> discord.Embed:
    day_acts: dict[int, list] = {}
    for act in activities:
        d = int(act["date"].split("-")[2])
        day_acts.setdefault(d, []).append(act)

    cal_text = _calendar_text(year, month, set(day_acts.keys()))

    embed = discord.Embed(
        title=f"📅  {MONTHS_ES[month]} {year}",
        description=f"```\n{cal_text}\n```",
        color=0x00B4D8,
    )

    if day_acts:
        lines = []
        for day in sorted(day_acts.keys()):
            sports = "  ".join(
                f"{sport_emoji(a['sport_type'])} {a['sport_type'].title()}"
                for a in day_acts[day]
            )
            lines.append(f"**{day:02d}**: {sports}")
        embed.add_field(name="Actividades del mes", value="\n".join(lines[:20]), inline=False)
        if len(lines) > 20:
            embed.add_field(name="(cont.)", value="\n".join(lines[20:]), inline=False)
    else:
        embed.add_field(
            name="Sin actividades",
            value="No hay actividades registradas este mes.\nUsa `/registrar` para añadir una.",
            inline=False,
        )

    total = len(activities)
    active = len(day_acts)
    embed.set_footer(
        text=f"✅ {total} actividad{'es' if total != 1 else ''}  ·  "
             f"📆 {active} día{'s' if active != 1 else ''} activo{'s' if active != 1 else ''}"
    )
    return embed


# ── Interactive calendar view ──────────────────────────────────────────────────

class CalendarView(discord.ui.View):
    def __init__(self, user_id: str, year: int, month: int):
        super().__init__(timeout=300)
        self.user_id = user_id
        self.year = year
        self.month = month

    async def _refresh(self, interaction: discord.Interaction) -> None:
        acts = db.get_activities_for_month(self.user_id, self.year, self.month)
        embed = build_calendar_embed(self.year, self.month, acts)
        await interaction.response.edit_message(embed=embed, view=self)

    @discord.ui.button(label="◀ Anterior", style=discord.ButtonStyle.secondary)
    async def prev_month(self, interaction: discord.Interaction, _: discord.ui.Button) -> None:
        if self.month == 1:
            self.month, self.year = 12, self.year - 1
        else:
            self.month -= 1
        await self._refresh(interaction)

    @discord.ui.button(label="• Hoy •", style=discord.ButtonStyle.primary)
    async def go_today(self, interaction: discord.Interaction, _: discord.ui.Button) -> None:
        today = date.today()
        self.year, self.month = today.year, today.month
        await self._refresh(interaction)

    @discord.ui.button(label="Siguiente ▶", style=discord.ButtonStyle.secondary)
    async def next_month(self, interaction: discord.Interaction, _: discord.ui.Button) -> None:
        if self.month == 12:
            self.month, self.year = 1, self.year + 1
        else:
            self.month += 1
        await self._refresh(interaction)


# ── Bot setup ──────────────────────────────────────────────────────────────────

intents = discord.Intents.default()
bot = commands.Bot(command_prefix="!", intents=intents)


@bot.event
async def on_ready() -> None:
    db.init_db()
    synced = await bot.tree.sync()
    print(f"✅  {bot.user} activo  |  {len(synced)} comandos sincronizados")


# ── /registrar ─────────────────────────────────────────────────────────────────

@bot.tree.command(name="registrar", description="Registra una actividad deportiva")
@app_commands.describe(
    deporte="Tipo de deporte (ej: correr, gym, fútbol)",
    fecha="Fecha: YYYY-MM-DD, DD/MM/YYYY, 'hoy' o 'ayer'. Por defecto: hoy",
    descripcion="Descripción opcional (duración, distancia, notas…)",
)
async def registrar(
    interaction: discord.Interaction,
    deporte: str,
    fecha: Optional[str] = None,
    descripcion: Optional[str] = None,
) -> None:
    activity_date = date.today() if fecha is None else parse_date(fecha)
    if activity_date is None:
        await interaction.response.send_message(
            "❌ Formato de fecha inválido. Usa `YYYY-MM-DD`, `DD/MM/YYYY`, `hoy` o `ayer`.",
            ephemeral=True,
        )
        return
    if activity_date > date.today():
        await interaction.response.send_message(
            "❌ No puedes registrar actividades en fechas futuras.", ephemeral=True
        )
        return

    activity_id = db.add_activity(
        str(interaction.user.id),
        activity_date.isoformat(),
        deporte.strip(),
        descripcion,
    )

    emoji = sport_emoji(deporte)
    embed = discord.Embed(title=f"{emoji}  Actividad registrada", color=0x2ECC71)
    embed.add_field(name="Deporte", value=f"{emoji} {deporte.title()}", inline=True)
    embed.add_field(name="Fecha", value=f"📅 {activity_date.strftime('%d/%m/%Y')}", inline=True)
    if descripcion:
        embed.add_field(name="Descripción", value=descripcion, inline=False)
    embed.set_footer(text=f"ID #{activity_id}  ·  {interaction.user.display_name}")
    await interaction.response.send_message(embed=embed)


@registrar.autocomplete("deporte")
async def sport_autocomplete(
    _: discord.Interaction, current: str
) -> list[app_commands.Choice[str]]:
    matches = [s for s in SPORTS_LIST if current.lower() in s.lower()][:25]
    return [
        app_commands.Choice(name=f"{sport_emoji(s)} {s.title()}", value=s)
        for s in matches
    ]


# ── /calendario ────────────────────────────────────────────────────────────────

@bot.tree.command(name="calendario", description="Muestra tu calendario de actividades del mes")
@app_commands.describe(mes="Mes (1-12). Por defecto: mes actual", anio="Año. Por defecto: año actual")
@app_commands.rename(anio="año")
async def calendario(
    interaction: discord.Interaction,
    mes: Optional[int] = None,
    anio: Optional[int] = None,
) -> None:
    today = date.today()
    month = mes if mes is not None else today.month
    year = anio if anio is not None else today.year

    if not 1 <= month <= 12:
        await interaction.response.send_message("❌ El mes debe estar entre 1 y 12.", ephemeral=True)
        return
    if not 2000 <= year <= 2100:
        await interaction.response.send_message("❌ Año inválido (2000–2100).", ephemeral=True)
        return

    acts = db.get_activities_for_month(str(interaction.user.id), year, month)
    embed = build_calendar_embed(year, month, acts)
    view = CalendarView(str(interaction.user.id), year, month)
    await interaction.response.send_message(embed=embed, view=view)


# ── /dia ───────────────────────────────────────────────────────────────────────

@bot.tree.command(name="dia", description="Muestra las actividades de un día específico")
@app_commands.describe(fecha="Fecha a consultar. Por defecto: hoy")
async def dia(
    interaction: discord.Interaction,
    fecha: Optional[str] = None,
) -> None:
    activity_date = date.today() if fecha is None else parse_date(fecha)
    if activity_date is None:
        await interaction.response.send_message(
            "❌ Formato de fecha inválido. Usa `YYYY-MM-DD`, `DD/MM/YYYY`, `hoy` o `ayer`.",
            ephemeral=True,
        )
        return

    acts = db.get_activities_for_day(str(interaction.user.id), activity_date.isoformat())

    if not acts:
        embed = discord.Embed(
            title=f"📅  {activity_date.strftime('%d/%m/%Y')}",
            description="No hay actividades en este día.\nUsa `/registrar` para añadir una.",
            color=0x95A5A6,
        )
        await interaction.response.send_message(embed=embed, ephemeral=True)
        return

    embed = discord.Embed(
        title=f"📅  {activity_date.strftime('%d/%m/%Y')}",
        color=0x00B4D8,
    )
    for act in acts:
        emoji = sport_emoji(act["sport_type"])
        embed.add_field(
            name=f"{emoji} {act['sport_type'].title()}  (ID #{act['id']})",
            value=act["description"] or "_Sin descripción_",
            inline=False,
        )
    embed.set_footer(
        text=f"{len(acts)} actividad{'es' if len(acts) != 1 else ''}  ·  {interaction.user.display_name}"
    )
    await interaction.response.send_message(embed=embed)


# ── /estadisticas ──────────────────────────────────────────────────────────────

@bot.tree.command(name="estadisticas", description="Tus estadísticas deportivas personales")
@app_commands.describe(mes="Mes (1-12). Por defecto: mes actual", anio="Año. Por defecto: año actual")
@app_commands.rename(anio="año")
async def estadisticas(
    interaction: discord.Interaction,
    mes: Optional[int] = None,
    anio: Optional[int] = None,
) -> None:
    today = date.today()
    month = mes if mes is not None else today.month
    year = anio if anio is not None else today.year

    if not 1 <= month <= 12:
        await interaction.response.send_message("❌ El mes debe estar entre 1 y 12.", ephemeral=True)
        return

    monthly = db.get_monthly_stats(str(interaction.user.id), year, month)
    overall = db.get_all_time_stats(str(interaction.user.id))
    streak = db.get_streak(str(interaction.user.id))

    days_in_month = calendar.monthrange(year, month)[1]
    pct = (monthly["active_days"] / days_in_month * 100) if days_in_month > 0 else 0

    embed = discord.Embed(
        title=f"📊  Estadísticas — {MONTHS_ES[month]} {year}",
        color=0x9B59B6,
    )
    embed.set_author(
        name=interaction.user.display_name,
        icon_url=interaction.user.display_avatar.url,
    )

    embed.add_field(
        name="Este mes",
        value=(
            f"🏃 **{monthly['total']}** actividades\n"
            f"📆 **{monthly['active_days']}** / {days_in_month} días ({pct:.0f}%)"
        ),
        inline=True,
    )
    embed.add_field(
        name="Histórico",
        value=(
            f"🏆 **{overall['total']}** actividades\n"
            f"🔥 Racha actual: **{streak}** día{'s' if streak != 1 else ''}"
        ),
        inline=True,
    )

    if monthly["sport_counts"]:
        embed.add_field(
            name="🥇 Top deportes del mes",
            value="\n".join(
                f"{i + 1}. {sport_emoji(s)} {s.title()} — **{c}**"
                for i, (s, c) in enumerate(monthly["sport_counts"])
            ),
            inline=False,
        )

    if overall["sport_counts"]:
        embed.add_field(
            name="🌟 Deportes favoritos (histórico)",
            value="\n".join(
                f"{i + 1}. {sport_emoji(s)} {s.title()} — **{c}**"
                for i, (s, c) in enumerate(overall["sport_counts"])
            ),
            inline=False,
        )

    if monthly["busiest_day"]:
        bd = monthly["busiest_day"]
        d = datetime.strptime(bd["date"], "%Y-%m-%d")
        embed.add_field(
            name="📌 Día más activo del mes",
            value=f"{d.strftime('%d/%m/%Y')} · {bd['cnt']} actividad{'es' if bd['cnt'] != 1 else ''}",
            inline=False,
        )

    if overall["first_date"]:
        embed.set_footer(text=f"Registrando desde {overall['first_date']}")

    await interaction.response.send_message(embed=embed)


# ── /borrar ────────────────────────────────────────────────────────────────────

@bot.tree.command(name="borrar", description="Elimina una actividad por su ID (ver IDs con /dia)")
@app_commands.describe(id="ID de la actividad a eliminar")
async def borrar(interaction: discord.Interaction, id: int) -> None:
    deleted = db.delete_activity(id, str(interaction.user.id))
    if deleted:
        await interaction.response.send_message(
            f"✅ Actividad **#{id}** eliminada.", ephemeral=True
        )
    else:
        await interaction.response.send_message(
            f"❌ No se encontró la actividad **#{id}** o no te pertenece.", ephemeral=True
        )


# ── /ayuda ─────────────────────────────────────────────────────────────────────

@bot.tree.command(name="ayuda", description="Lista de comandos disponibles")
async def ayuda(interaction: discord.Interaction) -> None:
    embed = discord.Embed(
        title="🤖  Sports Tracker — Comandos",
        description="Registra y visualiza tus actividades deportivas diarias.",
        color=0xF39C12,
    )
    embed.add_field(
        name="📝 `/registrar`",
        value="`deporte` *(req)* · `fecha` · `descripcion`\nRegistra una actividad. El deporte tiene autocompletado.",
        inline=False,
    )
    embed.add_field(
        name="📅 `/calendario`",
        value="`mes` · `año`\nMuestra el mes con los días activos marcados como **[X]**. Botones para navegar.",
        inline=False,
    )
    embed.add_field(
        name="🔍 `/dia`",
        value="`fecha`\nDetalle completo de todas las actividades de un día.",
        inline=False,
    )
    embed.add_field(
        name="📊 `/estadisticas`",
        value="`mes` · `año`\nTotal de actividades, días activos, deportes favoritos y racha.",
        inline=False,
    )
    embed.add_field(
        name="🗑️ `/borrar`",
        value="`id` *(req)*\nElimina una actividad. Consulta los IDs con `/dia`.",
        inline=False,
    )
    embed.add_field(
        name="📅 Formatos de fecha",
        value="`YYYY-MM-DD`  ·  `DD/MM/YYYY`  ·  `hoy`  ·  `ayer`",
        inline=False,
    )
    await interaction.response.send_message(embed=embed, ephemeral=True)


# ── Entry point ────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    token = os.getenv("DISCORD_TOKEN")
    if not token:
        raise RuntimeError("DISCORD_TOKEN no encontrado. Crea un archivo .env con la variable.")
    bot.run(token)
