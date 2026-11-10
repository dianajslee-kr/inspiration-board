/**
 * Gmail → Inspiration Board (free, runs in your own Google account).
 *
 * Any email with the Gmail label "board" is sent to your board, then labeled "board/saved".
 * Easiest: forward things to  yourname+board@gmail.com  and add a Gmail filter
 * "To: yourname+board@gmail.com → Apply label: board".
 *
 * Don't forward confidential client or participant emails: tagging uses the free Gemini tier.
 *
 * Setup (once):
 *  1. script.google.com → New project → paste this file → Save.
 *  2. Project Settings (gear) → Script properties → Add:
 *       CAPTURE_KEY = your ibk_… key (Inspiration Board → Settings → Capture keys → make one called "Email")
 *  3. Run "setup" once (▶), allow the permissions it asks for.
 *     It creates the labels and a trigger that runs every 10 minutes.
 */

var BOARD_URL = "https://inspiration-board-one.vercel.app/api/capture";
var MAX_TEXT = 3000;
var MAX_IMAGES = 4;

function setup() {
  GmailApp.getUserLabelByName("board") || GmailApp.createLabel("board");
  GmailApp.getUserLabelByName("board/saved") || GmailApp.createLabel("board/saved");
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === "sendToBoard") ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger("sendToBoard").timeBased().everyMinutes(10).create();
  sendToBoard();
}

function sendToBoard() {
  var key = PropertiesService.getScriptProperties().getProperty("CAPTURE_KEY");
  if (!key) throw new Error("Add CAPTURE_KEY in Project Settings → Script properties.");
  var saved = GmailApp.getUserLabelByName("board/saved") || GmailApp.createLabel("board/saved");
  var threads = GmailApp.search("label:board -label:board-saved", 0, 20);
  threads.forEach(function (thread) {
    var msg = thread.getMessages().pop();
    var body = (msg.getPlainBody() || "")
      .replace(/\r/g, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
      .slice(0, MAX_TEXT);
    // Sender NAME only (no email address): saves go to free Gemini for tagging.
    var from = msg.getFrom().replace(/\s*<[^>]*>\s*/, "").replace(/"/g, "").trim() || "email";
    var text = "📧 " + msg.getSubject() + "\nFrom: " + from + "\n\n" + body;
    var payload = { text: text, source: "email" };
    msg.getAttachments({ includeInlineImages: false }).filter(function (a) {
      return /^image\//.test(a.getContentType()) && a.getSize() < 4 * 1024 * 1024;
    }).slice(0, MAX_IMAGES).forEach(function (a, i) {
      payload["file" + i] = a.copyBlob();
    });
    var res = UrlFetchApp.fetch(BOARD_URL, {
      method: "post",
      headers: { Authorization: "Bearer " + key },
      payload: payload, // with files this becomes multipart/form-data automatically
      muteHttpExceptions: true,
    });
    if (res.getResponseCode() === 200) thread.addLabel(saved);
    else console.log("Board said " + res.getResponseCode() + ": " + res.getContentText().slice(0, 200));
  });
}
