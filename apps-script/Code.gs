/**
 * Backend do Amigo Secreto — usa esta própria folha de cálculo como base de dados.
 * Cola este ficheiro em Extensões › Apps Script e publica como Web App (ver README.md).
 */
const SHEET_NAME = 'Sugestoes';
const HEADERS = ['id', 'pessoa', 'presente', 'link', 'preco', 'notas', 'criado'];

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
  }
  return sh;
}

function readAll_() {
  const values = getSheet_().getDataRange().getValues();
  values.shift();
  return values
    .filter(r => r[0] && r[1])
    .map(r => Object.fromEntries(HEADERS.map((h, i) => [h, r[i] instanceof Date ? r[i].toISOString() : String(r[i])])));
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

const clean_ = (v, max) => String(v || '').trim().slice(0, max);

function doGet() {
  return json_({ ok: true, items: readAll_() });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const body = JSON.parse(e.postData.contents);
    const sh = getSheet_();
    const item = body.item || {};
    const row = [
      clean_(item.pessoa, 60), clean_(item.presente, 200), clean_(item.link, 500),
      clean_(item.preco, 30), clean_(item.notas, 500),
    ];

    if (body.action === 'add') {
      if (!row[0] || !row[1]) throw new Error('Falta o nome ou o presente.');
      sh.appendRow([Utilities.getUuid(), ...row, new Date()]);
    } else if (body.action === 'update' || body.action === 'delete') {
      const ids = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 1).getValues().map(r => String(r[0]));
      const idx = ids.indexOf(String(body.id));
      if (idx < 0) throw new Error('Sugestão não encontrada.');
      if (body.action === 'delete') sh.deleteRow(idx + 2);
      else sh.getRange(idx + 2, 2, 1, row.length).setValues([row]);
    } else {
      throw new Error('Ação desconhecida.');
    }
    return json_({ ok: true, items: readAll_() });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  } finally {
    lock.releaseLock();
  }
}
