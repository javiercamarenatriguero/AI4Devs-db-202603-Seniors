# Text-to-SQL Assistant

Convierte descripción en lenguaje natural → SQL optimizado con índices.

## Uso

Invoca vía Claude Code:

```
Analiza mi db schema y genera SQL para:
[descripción natural de lo que necesitas]
```

## Pipeline

1. **Introspect schema** (`\d+` en psql o `information_schema`)
2. **Parse requerimiento** → identifica tablas, joins, filtros, ordenamiento
3. **Draft SQL** → WITH clauses para legibilidad, WHERE conditions parametrizadas
4. **Índice recomendación** → basado en WHERE/JOIN/ORDER BY
5. **EXPLAIN ANALYZE** → valida performance, sugiere desnormalización si needed

## Ejemplos

### Input
```
Quiero usuarios activos en los últimos 30 días con su cantidad de posts
```

### Output
```sql
-- Índices recomendados:
-- CREATE INDEX idx_users_updated_at ON "User"(updatedAt DESC);
-- CREATE INDEX idx_posts_user_id ON "Post"(userId);
-- CREATE INDEX idx_posts_created_at ON "Post"(createdAt DESC);

SELECT 
  u.id,
  u.email,
  u.updatedAt,
  COUNT(p.id) as post_count
FROM "User" u
LEFT JOIN "Post" p ON p.userId = u.id AND p.createdAt > NOW() - INTERVAL '30 days'
WHERE u.updatedAt > NOW() - INTERVAL '30 days'
GROUP BY u.id
ORDER BY post_count DESC;

-- EXPLAIN (ANALYZE, BUFFERS, VERBOSE) ...
```

## Luego copia SQL + índices a tu Prisma/Drizzle schema o ejecuta directo.
