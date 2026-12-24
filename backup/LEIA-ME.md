# Backups do banco

Uma pasta por data. Cada uma tem:

- `*.json`: cópia completa de cada lista do Firestore (é o que a restauração usa).
- `ninjas.csv`: para abrir no Excel (separador `;`).
- `ninjas.sql`: para bancos SQL (PostgreSQL, SQLite, MySQL). O Firestore não roda SQL.

## Restaurar no Firebase

Precisa do Node 18 ou mais novo. Na raiz do projeto:

    node backup/restaurar.js 2026-12-24             # só compara
    node backup/restaurar.js 2026-12-24 --gravar    # grava o que mudou ou sumiu

A restauração não apaga nada. Ninjas criados depois do backup continuam no banco.
