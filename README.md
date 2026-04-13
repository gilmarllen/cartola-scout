# Cartola Scout

Daily automation that fetches player data from the [Cartola FC](https://cartola.globo.com) public API and syncs it into a Google Sheet.

## What it does

On each run it:

1. Fetches all players from `api.cartola.globo.com/atletas/mercado`
2. Resolves `clube_id`, `posicao_id`, and `status_id` to their human-readable names
3. Flattens per-player scout stats into `scout_*` columns (e.g. `scout_DE`, `scout_GS`)
4. Rewrites the entire Google Sheet with fresh headers and data

## Requirements

- Node.js 18+
- A Google Cloud service account with access to the Google Sheets API
- A Google Sheet shared with the service account

## Setup

### 1. Clone and install dependencies

```bash
git clone https://github.com/gilmarllen/cartola-scout.git
cd cartola-scout
npm install
```

### 2. Create a Google Cloud service account

1. Go to [Google Cloud Console](https://console.cloud.google.com) and create a project (or use an existing one)
2. Navigate to **APIs & Services** → **Library** → search for **Google Sheets API** → **Enable**
3. Go to **APIs & Services** → **Credentials** → **Create Credentials** → **Service Account**
4. Fill in a name and click **Done**
5. Click the service account you just created → **Keys** tab → **Add Key** → **Create new key** → **JSON**
6. Save the downloaded file as `service-account.json` in the project root

### 3. Share your Google Sheet with the service account

1. Open the `service-account.json` file and copy the `client_email` value (looks like `name@project.iam.gserviceaccount.com`)
2. Open your Google Sheet → click **Share** → paste the email → set role to **Editor** → **Send**

### 4. Configure environment variables

Copy the example and fill in your values:

```bash
cp .env.example .env
```

Edit `.env`:

```env
SPREADSHEET_ID=your-google-sheet-id-here
SHEET_NAME=Sheet1
GOOGLE_APPLICATION_CREDENTIALS=./service-account.json
```

The `SPREADSHEET_ID` is the long string in your sheet's URL:
```
https://docs.google.com/spreadsheets/d/THIS_IS_THE_ID/edit
```

### 5. Run

```bash
node index.js
```

You should see output like:
```
Fetching Cartola API...
Fetched 742 athletes.
Clearing sheet...
Writing data...
Done. 742 athletes written to "Sheet1" (28 columns, 12 scout stats).
```

## Output columns

| Column | Description |
|---|---|
| `atleta_id` | Unique player ID |
| `nome` | Full name |
| `apelido` | Display name |
| `apelido_abreviado` | Abbreviated display name |
| `slug` | URL-friendly name |
| `clube` | Club abbreviation (e.g. `FLA`, `SAO`) |
| `posicao` | Position abbreviation (`gol`, `lat`, `zag`, `mei`, `ata`, `tec`) |
| `status` | Player status (`Provável`, `Dúvida`, `Contundido`, `Suspenso`, `Nulo`) |
| `pontos_num` | Points scored in the last round |
| `media_num` | Average points |
| `preco_num` | Current price |
| `variacao_num` | Price variation |
| `jogos_num` | Number of games played |
| `rodada_id` | Current round ID |
| `entrou_em_campo` | Whether the player entered the field |
| `foto` | Player photo URL |
| `scout_*` | Scout stats (e.g. `scout_DE`, `scout_GS`, `scout_CA`) — columns are generated dynamically based on available data |

## Scheduling with PM2

On your VPS, use [PM2](https://pm2.keymetrics.io) to run the script on a daily cron:

```bash
# Run once to verify
node index.js

# Schedule daily at 6am
pm2 start index.js --name cartola-scout --cron "0 6 * * *" --no-autorestart
pm2 save
pm2 startup  # follow the printed command to persist across reboots
```
