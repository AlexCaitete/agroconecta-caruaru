CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome_completo VARCHAR(150) NOT NULL,
    telefone VARCHAR(20) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    comunidade_bairro VARCHAR(100) NOT NULL,
    perfil VARCHAR(20) NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT 1,
    data_criacao TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS culturas_catalogo (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome VARCHAR(100) NOT NULL UNIQUE,
    ciclo_medio_dias INTEGER NOT NULL,
    unidade_medida VARCHAR(30) NOT NULL,
    icone_identificador VARCHAR(60)
);

CREATE TABLE IF NOT EXISTS lotes_plantio (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    produtor_id INTEGER NOT NULL,
    cultura_id INTEGER NOT NULL,
    nome_lote VARCHAR(120) NOT NULL,
    data_plantio DATE NOT NULL,
    data_estimada_colheita DATE NOT NULL,
    volume_estimado REAL NOT NULL,
    volume_disponivel REAL NOT NULL,
    status VARCHAR(30) NOT NULL
);

CREATE TABLE IF NOT EXISTS demandas_compradores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    comprador_id INTEGER NOT NULL,
    cultura_id INTEGER NOT NULL,
    volume_necessario REAL NOT NULL,
    volume_atendido REAL NOT NULL DEFAULT 0,
    data_limite_entrega DATE NOT NULL,
    tipo_demanda VARCHAR(30) NOT NULL,
    titulo_edital VARCHAR(150),
    observacoes VARCHAR(500),
    status VARCHAR(30) NOT NULL
);

CREATE TABLE IF NOT EXISTS matching_conexoes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lote_plantio_id INTEGER NOT NULL,
    demanda_comprador_id INTEGER NOT NULL,
    volume_atendido REAL NOT NULL,
    percentual_compatibilidade REAL NOT NULL,
    status VARCHAR(30) NOT NULL,
    data_conexao TIMESTAMP NOT NULL
);
