require('dotenv').config();
const { google } = require('googleapis');

const CARTOLA_API = 'http://api.cartola.globo.com/atletas/mercado';

const FIXED_COLS = [
  'atleta_id', 'nome', 'apelido', 'apelido_abreviado', 'slug',
  'clube', 'posicao', 'status',
  'pontos_num', 'media_num', 'preco_num', 'variacao_num',
  'jogos_num', 'rodada_id', 'entrou_em_campo', 'foto',
];

async function main() {
  const spreadsheetId = process.env.SPREADSHEET_ID;
  const sheetName = process.env.SHEET_NAME || 'Sheet1';

  if (!spreadsheetId) {
    throw new Error('SPREADSHEET_ID is not set in .env');
  }

  // Auth
  const auth = new google.auth.GoogleAuth({
    keyFile: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  const sheets = google.sheets({ version: 'v4', auth });

  // Fetch Cartola API
  console.log('Fetching Cartola API...');
  const response = await fetch(CARTOLA_API);
  if (!response.ok) {
    throw new Error(`API request failed: ${response.status} ${response.statusText}`);
  }
  const { atletas, clubes, posicoes, status } = await response.json();
  console.log(`Fetched ${atletas.length} athletes.`);

  // Collect all unique scout keys across all athletes
  const scoutKeySet = new Set();
  for (const athlete of atletas) {
    for (const key of Object.keys(athlete.scout ?? {})) {
      scoutKeySet.add(key);
    }
  }
  const scoutCols = Array.from(scoutKeySet).sort();
  const headers = [...FIXED_COLS, ...scoutCols.map(k => `scout_${k}`)];

  // Map athletes to row arrays
  const rows = atletas.map(athlete => {
    const clube = clubes[athlete.clube_id]?.abreviacao ?? '';
    const posicao = posicoes[athlete.posicao_id]?.abreviacao ?? '';
    const statusNome = status[athlete.status_id]?.nome ?? '';

    const fixed = [
      athlete.atleta_id,
      athlete.nome,
      athlete.apelido,
      athlete.apelido_abreviado,
      athlete.slug,
      clube,
      posicao,
      statusNome,
      athlete.pontos_num,
      athlete.media_num,
      athlete.preco_num,
      athlete.variacao_num,
      athlete.jogos_num,
      athlete.rodada_id,
      athlete.entrou_em_campo,
      athlete.foto,
    ];

    const scout = scoutCols.map(k => athlete.scout?.[k] ?? '');

    return [...fixed, ...scout];
  });

  // Clear the entire sheet
  console.log('Clearing sheet...');
  await sheets.spreadsheets.values.clear({
    spreadsheetId,
    range: sheetName,
  });

  // Write headers + data in one call
  console.log('Writing data...');
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${sheetName}!A1`,
    valueInputOption: 'RAW',
    requestBody: {
      values: [headers, ...rows],
    },
  });

  console.log(`Done. ${rows.length} athletes written to "${sheetName}" (${headers.length} columns, ${scoutCols.length} scout stats).`);
  console.log(`Timestamp: ${new Date().toISOString()}`);
}

main().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
