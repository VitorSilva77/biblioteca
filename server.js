require('dotenv').config();
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const path = require('path');

const app = express();
const port = 3000;

app.use(express.json());
app.use(cors());

//config do banco
const db = mysql.createConnection({
    host: process.env.DB_HOST ,
    user:  process.env.DB_USER ,
    password: process.env.DB_PASSWORD ,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT ,
    waitForConnections: true,
    queueLimit: 0
});


app.get('/api/livros', (req, res) => {
    const sql = 'SELECT * FROM acervo';
    db.query(sql, (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(results);
    });
});

app.post('/api/livros', (req, res) => {
    const {exemplar} = req.body;
    if(!exemplar){
        return res.status(400).json({ error: 'Exemplar é obrigatório' });
    }
    const sql = 'update acervo set scan = now() where exemplar = ?';
    db.query(sql, [exemplar], (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (results.affectedRows > 0) {
            res.json({sucesso: true}); 
        } else {
            res.status(404).json({ error: 'Exemplar não encontrado' });
        }
    });
});


app.post('/api/livros/create', (req, res) => {
    const { exemplar, titulo, transform_class, acervo } = req.body;

    if (!exemplar || !titulo || !transform_class) {
        return res.status(400).json({ error: 'Campos obrigatórios: Exemplar, Título e Classificação.' });
    }

    const sql = 'INSERT INTO acervo (exemplar, titulo, transform_class, classificacao, acervo, scan) VALUES (?, ?, ?, ?, ?, \'\')';
    
    db.query(sql, [exemplar, titulo, transform_class, transform_class, acervo], (err, results) => {
        if (err) {
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({ error: 'Este número de exemplar já está cadastrado.' });
            }
            return res.status(500).json({ error: err.message });
        }
        
        res.status(201).json({ sucesso: true, message: 'Exemplar criado com sucesso' });
    });
});

app.use(express.static(path.join(__dirname, 'public')));

app.listen(port, () => {
    console.log(`Servidor rodando em http://localhost:${port}`);
});