import { DatabaseSync } from "node:sqlite";
import { verify, sign } from "node:crypto";
import assert from "node:assert/strict";
import { compile } from "./schema.mjs";
import { unique } from "./domain.mjs";
export function seal(pack, key) {
  const body = JSON.stringify(pack);
  return JSON.stringify({
    body,
    signature: sign(null, Buffer.from(body), key).toString("base64"),
  });
}
export class Store {
  constructor(path, key) {
    this.key = key;
    this.db = new DatabaseSync(path);
    this.db.exec(`
 PRAGMA synchronous=FULL;
 CREATE TABLE IF NOT EXISTS active(packId TEXT PRIMARY KEY,release INTEGER);
 CREATE TABLE IF NOT EXISTS items(pack TEXT,id TEXT,rev INTEGER,body TEXT,PRIMARY KEY(pack,id));
 CREATE TABLE IF NOT EXISTS retired(pack TEXT,id TEXT,PRIMARY KEY(pack,id));
 CREATE TABLE IF NOT EXISTS attempts(id INTEGER PRIMARY KEY,pack TEXT,qid TEXT,release INTEGER,rev INTEGER,chosen TEXT,answer TEXT,score INTEGER,choiceId TEXT);
 CREATE TABLE IF NOT EXISTS grades(attempt INTEGER,revision INTEGER,score INTEGER,PRIMARY KEY(attempt,revision));`);
  }
  status() {
    return this.db.prepare("SELECT * FROM active").all();
  }
  item(pack, id) {
    const row = this.db
      .prepare("SELECT body FROM items WHERE pack=? AND id=?")
      .get(pack, id);
    return row && JSON.parse(row.body);
  }
  install(raw) {
    assert(Buffer.byteLength(raw) <= 8 * 1024 * 1024);
    const { body, signature } = JSON.parse(raw);
    assert(
      typeof body === "string" &&
        this.key?.asymmetricKeyType === "ed25519" &&
        verify(
          null,
          Buffer.from(body),
          this.key,
          Buffer.from(signature, "base64"),
        ),
      "invalid signature or missing trusted key",
    );
    const { packId, release, lessons, withdrawn, scope, schemaVersion } =
      JSON.parse(body);
    assert(
      schemaVersion === "0.2" &&
        typeof packId === "string" &&
        /^[a-z0-9-]{1,64}$/.test(packId) &&
        Number.isSafeInteger(release) &&
        release > 0,
    );
    assert(
      ["personal", "friends-local"].includes(scope) &&
        Array.isArray(lessons) &&
        lessons.length <= 188 &&
        Array.isArray(withdrawn) &&
        withdrawn.every((x) => typeof x === "string"),
    );
    unique([...withdrawn, ...lessons.map((l) => l.question.id)]);
    for (const l of lessons) {
      compile(l);
      assert(
        l.question.scope === scope && l.question.reviewStatus !== "withdrawn",
      );
    }
    const db = this.db;
    db.exec("BEGIN IMMEDIATE");
    try {
      assert(
        release >
          (db.prepare("SELECT release FROM active WHERE packId=?").get(packId)
            ?.release ?? 0),
        "stale release",
      );
      const old = db
        .prepare("SELECT id,rev,body FROM items WHERE pack=?")
        .all(packId);
      db.prepare("DELETE FROM items WHERE pack=?").run(packId);
      for (const id of withdrawn)
        db.prepare("INSERT OR IGNORE INTO retired VALUES(?,?)").run(packId, id);
      for (const l of lessons) {
        const { id, revision } = l.question,
          prev = old.find((v) => v.id === id),
          text = JSON.stringify(l);
        assert(
          !db
            .prepare("SELECT 1 FROM retired WHERE pack=? AND id=?")
            .get(packId, id),
          "withdrawn",
        );
        assert(
          !prev || revision > prev.rev || text === prev.body,
          "revision conflict",
        );
        db.prepare("INSERT INTO items VALUES(?,?,?,?)").run(
          packId,
          id,
          revision,
          text,
        );
      }
      assert(
        old.every(
          (x) =>
            withdrawn.includes(x.id) ||
            lessons.some((l) => l.question.id === x.id),
        ),
        "missing withdrawal",
      );
      db.prepare("INSERT OR REPLACE INTO active VALUES(?,?)").run(
        packId,
        release,
      );
      db.exec("COMMIT");
      return { packId, release };
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  submit(pack, id, release, choice) {
    const q = this.item(pack, id)?.question;
    assert(
      q?.kind === "single" &&
        this.status().some((x) => x.packId === pack && x.release === release),
      "stale paper",
    );
    const text = (k) => q.options.find((x) => x.id === k).text;
    const score =
      q.reviewStatus === "reviewed"
        ? Number(choice === q.correctOptionId) * q.points
        : null;
    return this.db
      .prepare(
        "INSERT INTO attempts(pack,qid,release,rev,chosen,answer,score,choiceId) VALUES(?,?,?,?,?,?,?,?)",
      )
      .run(
        pack,
        id,
        release,
        q.revision,
        text(choice),
        text(q.correctOptionId),
        score,
        choice,
      ).lastInsertRowid;
  }
  review(attemptId, confirmRevision) {
    const a = this.db
      .prepare("SELECT * FROM attempts WHERE id=?")
      .get(attemptId);
    assert(a);
    const q = this.item(a.pack, a.qid)?.question;
    const opt = q?.options?.find((x) => x.id === a.choiceId);
    const allowed = !!(
      q?.reviewStatus === "reviewed" &&
      q.revision > a.rev &&
      opt &&
      opt.text === a.chosen &&
      !this.db
        .prepare("SELECT 1 FROM grades WHERE attempt=? AND revision=?")
        .get(attemptId, q.revision)
    );
    if (confirmRevision !== undefined) {
      assert(allowed && confirmRevision === q.revision);
      this.db
        .prepare("INSERT INTO grades VALUES(?,?,?)")
        .run(
          attemptId,
          q.revision,
          Number(q.correctOptionId === a.choiceId) * q.points,
        );
    }
    return {
      attemptId,
      questionId: a.qid,
      chosen: a.chosen,
      oldAnswer: a.answer,
      newAnswer:
        q?.options?.find((x) => x.id === q.correctOptionId)?.text ?? null,
      originalScore: a.score,
      oldRevision: a.rev,
      newRevision: q?.revision ?? null,
      canRegrade: allowed && confirmRevision === undefined,
    };
  }
}
