import express from "express";
import db from "#db/client";

const app = express();

app.use(express.json());

app.get("/files", async (req, res, next) => {
  try {
    const sql = `
      SELECT
        files.*,
        folders.name AS folder_name
      FROM
        files
        JOIN folders ON files.folder_id = folders.id
    `;
    const { rows } = await db.query(sql);
    res.status(200).json(rows);
  } catch (err) {
    next(err);
  }
});

app.get("/folders", async (req, res, next) => {
  try {
    const { rows } = await db.query("SELECT * FROM folders");
    res.status(200).json(rows);
  } catch (err) {
    next(err);
  }
});

app.get("/folders/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    const sql = `
      SELECT
        folders.*,
        COALESCE(
          json_agg(files.*) FILTER (WHERE files.id IS NOT NULL),
          '[]'
        ) AS files
      FROM folders
      LEFT JOIN files ON folders.id = files.folder_id
      WHERE folders.id = $1
      GROUP BY folders.id
    `;

    const { rows } = await db.query(sql, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: "Folder not found" });
    }

    res.status(200).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

app.post("/folders/:id/files", async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({ error: "Request body is not provided" });
    }

    const { name, size } = req.body;

    if (!name || size === undefined) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const folderCheck = await db.query("SELECT id FROM folders WHERE id = $1", [id]);
    if (folderCheck.rows.length === 0) {
      return res.status(404).json({ error: "Folder not found" });
    }

    const sql = `
      INSERT INTO files (name, size, folder_id)
      VALUES ($1, $2, $3)
      RETURNING *
    `;
    const { rows } = await db.query(sql, [name, size, id]);

    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ error: "A file with this name already exists in this folder." });
    }
    next(err);
  }
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Internal Server Error" });
});

export default app;