# AgroConecta Caruaru — API REST (Unidade 2)

## 1. Identificação

- **Projeto:** AgroConecta Caruaru
- **Participantes:**
    - Alex Alves Caitete
    - Arielle Domingos
    - João Vitor Moreira dos Santos
    - Jonatas Lima
    - Luiz Sérgio Ribeiro Pereira
    - Mateus Mesquita
    - Nildson Nascimento
- **Turma:** _Análise e Desenvolvimento de Sistemas — 3º período_
- **Disciplina:** _Back-End_

---

## 2. Descrição

### Problema

Pequenos produtores rurais da região de Caruaru-PE enfrentam dificuldade para dar visibilidade à sua safra prevista e conectar sua produção diretamente a compradores locais (mercados, restaurantes, CEACA e editais públicos como PAA e PNAE). Por outro lado, compradores têm dificuldade para localizar oferta compatível em volume, cultura e prazo de entrega.

### Quem utilizaria o sistema

- **Produtores rurais (`PRODUTOR`):** cadastram lotes de plantio com cultura, data de plantio e volume estimado.
- **Compradores (`COMPRADOR`):** cadastram demandas de compra com volume necessário e data limite de entrega.

### Objetivo da aplicação

Disponibilizar uma **API REST Back-End** em Java com Spring Boot, SQLite e Hibernate capaz de gerenciar usuários (produtores e compradores), catálogo de culturas, lotes de plantio, demandas de compra e conexões de **matching**, garantindo validação de regras de negócio e persistência real em banco de dados local.

---

## 3. Funcionalidades

- **Usuários (`/api/usuarios`):** cadastro (`PRODUTOR` ou `COMPRADOR`), listagem geral, listagem filtrada por perfil (`?perfil=PRODUTOR`), listagem de usuários ativos (`GET /api/usuarios/ativos`), listagem de ativos filtrada por perfil (`GET /api/usuarios/ativos?perfil=PRODUTOR` ou `COMPRADOR`), busca por ID (`GET /api/usuarios/{id}`), desativação (`POST /api/usuarios/{id}/desativar`) e remoção (`DELETE /api/usuarios/{id}`), com verificação de vínculos com lotes e demandas.
- **Catálogo de Culturas (`/api/culturas`):** pré-carga automática de culturas regionais de Caruaru na primeira inicialização (Macaxeira, Milho Verde, Feijão Carioca, Tomate, Coentro, Alface, Inhame e Batata-doce), além de cadastro, listagem geral, filtro por nome (`GET /api/culturas?nome=milho`), busca por ID e remoção.
- **Lotes de Plantio (`/api/lotes-plantio`):** cadastro com cálculo automático da data estimada de colheita, listagem geral, filtro por status/cultura, rota dedicada de lotes disponíveis (`/api/lotes-plantio/disponiveis`), consulta por produtor (`GET /api/lotes-plantio/produtor/{produtorId}`), busca por ID e remoção.
- **Demandas de Compradores (`/api/demandas`):** cadastro de demanda comercial ou edital (PAA/PNAE), listagem geral, filtro por status, rota dedicada de demandas abertas (`/api/demandas/abertas`), consulta por comprador (`GET /api/demandas/comprador/{compradorId}`), encerramento (`POST /api/demandas/{id}/encerrar`), busca por ID e remoção.
- **Conexões de Matching (`/api/matchings`):** registro de conexão entre lote e demanda (`POST /api/matchings`), sugestão automática de lotes compatíveis para uma demanda (`GET /api/matchings/sugestoes/{demandaId}`), confirmação (`POST /api/matchings/{id}/confirmar`), cancelamento com estorno de volume (`POST /api/matchings/{id}/cancelar`), listagem com filtro por status e busca por ID.

---

## 4. Regras de Negócio

1. **E-mail único por usuário:** não é permitido cadastrar dois usuários com o mesmo e-mail (`400 Bad Request`).
2. **Desativação de usuários:** usuários podem ser desativados, alterando seu estado para inativo. Não é permitido desativar novamente um usuário que já esteja inativo (`409 Conflict`).
3. **Integridade na remoção de usuários:** não é permitido remover usuários que possuam lotes de plantio ou demandas vinculadas (`409 Conflict`).
4. **Apenas produtores cadastram lotes e previsão automática de colheita:** somente um usuário com perfil `PRODUTOR` pode cadastrar um `LotePlantio`; o volume estimado deve ser maior que zero e a `dataEstimadaColheita` é calculada automaticamente somando o `cicloMedioDias` da cultura à `dataPlantio`.
5. **Apenas compradores cadastram demandas com prazo válido:** somente um usuário com perfil `COMPRADOR` pode cadastrar uma `DemandaComprador`; o volume necessário deve ser maior que zero e a `dataLimiteEntrega` não pode ser anterior à data atual.
6. **Compatibilidade de cultura no matching (fluxo):** não é permitido conectar um `LotePlantio` e uma `DemandaComprador` de culturas diferentes (`409 Conflict`).
7. **Compatibilidade de prazo no matching (fluxo):** a `dataEstimadaColheita` do lote não pode ultrapassar a `dataLimiteEntrega` da demanda (`409 Conflict`).
8. **Controle de disponibilidade e volume (fluxo):** o volume solicitado não pode exceder o `volumeDisponivel` do lote nem o volume restante da demanda; lotes `COMERCIALIZADO`/`PERDIDO` e demandas `ATENDIDA`/`ENCERRADA` não aceitam novas conexões (`409 Conflict`).
9. **Mudança de estado persistida no banco (fluxo):** ao registrar um matching, o `volumeDisponivel` do lote é abatido (alterando o status para `COMERCIALIZADO` quando chega a zero) e o `volumeAtendido` da demanda é incrementado (alterando o status para `PARCIALMENTE_ATENDIDA` ou `ATENDIDA`), gravando tudo no SQLite.
10. **Transição controlada na finalização/cancelamento (fluxo):** somente conexões com status `PENDENTE` podem ser confirmadas ou canceladas; ao cancelar, o volume reservado é devolvido ao lote e estornado da demanda no banco de dados.
11. **Encerramento controlado de demandas:** demandas abertas podem ser encerradas manualmente (`POST /api/demandas/{id}/encerrar`), mas demandas já `ATENDIDA` ou `ENCERRADA` não podem ser encerradas novamente (`409 Conflict`).

---

## 5. Arquitetura

```text
Controller  (recebe requisições HTTP + DTOs e retorna JSON / status HTTP)
    ↓
Service     (executa regras de negócio e coordena operações entre entidades)
    ↓
Repository  (interfaces JpaRepository — acesso aos dados via Hibernate)
    ↓
Banco de dados SQLite (agroconecta.db)
```

- **Controller (`controller/`):** recebe requisições HTTP, valida DTOs de entrada (`dto/`), aciona os Services e devolve respostas em JSON com códigos HTTP coerentes (`200`, `201`, `204`, `400`, `404`, `409`). O tratamento centralizado de exceções fica em `GlobalExceptionHandler`.
- **Service (`service/`):** concentra todas as regras de negócio, validações de domínio e orquestração entre entidades, recebendo os repositórios por injeção de dependência via construtor.
- **Repository (`repository/`):** interfaces que estendem `JpaRepository`, delegando ao **Hibernate** (motor JPA do Spring Data JPA) a geração de SQL, persistência, consulta, atualização e remoção no SQLite.
- **Model (`model/`):** entidades mapeadas com `@Entity`, `@Table`, `@Id`, `@GeneratedValue(strategy = GenerationType.IDENTITY)` e `@Column`, além de métodos de domínio para controle de estado.

---

## 6. Persistência

- **Entidades persistidas no SQLite com Hibernate:** todas as 5 entidades do sistema são persistidas — `Usuario`, `CulturaCatalogo`, `LotePlantio`, `DemandaComprador` e também a entidade de fluxo `MatchingConexao` (nenhuma entidade fica apenas em memória).
- **Local do arquivo do banco:** `backend/agroconecta.db`, criado automaticamente dentro da pasta `backend/` na primeira execução (`jdbc:sqlite:agroconecta.db`).
- **Criação automática das tabelas:** na inicialização, o Spring Boot executa automaticamente o script [schema.sql](backend/src/main/resources/schema.sql) (`spring.sql.init.mode=always`), que cria todas as 5 tabelas com `CREATE TABLE IF NOT EXISTS` e chaves primárias `INTEGER PRIMARY KEY AUTOINCREMENT`. Na primeira inicialização, `InicializadorDadosCaruaru` também popula as 8 culturas iniciais caso a tabela esteja vazia.
- **Comportamento ao reiniciar a aplicação:** como todas as entidades (inclusive `MatchingConexao`) são gravadas no `agroconecta.db`, todos os cadastros, conexões e alterações de estado (como a redução de `volumeDisponivel` e mudança de status para `COMERCIALIZADO` ou `ATENDIDA`) permanecem salvos após encerrar e reiniciar a aplicação.

---

## 7. JDBC e Hibernate

No acesso tradicional com **JDBC**, quem programa precisa controlar manualmente cada etapa da comunicação com o banco: abrir conexões com `DriverManager`, escrever instruções SQL na mão (`INSERT`, `SELECT`, `UPDATE`, `DELETE`), montar parâmetros em `PreparedStatement`, executar `executeQuery()` / `executeUpdate()`, gerenciar blocos `try-with-resources`, percorrer o `ResultSet` coluna por coluna para reconstruir objetos Java e recuperar explicitamente os IDs gerados pelo banco. Qualquer mudança em um atributo da classe exige revisar várias strings SQL e trechos de mapeamento manual.

Com **Hibernate** (usado neste projeto via Spring Data JPA e `JpaRepository`), o foco muda de escrever SQL para **mapear as classes do domínio** com anotações como `@Entity`, `@Table`, `@Id`, `@GeneratedValue` e `@Column`. O framework traduz as operações de objeto (`save`, `findAll`, `findById`, `deleteById` e consultas derivadas por nome de método) para o SQL compatível com o SQLite através do `SQLiteDialect`, preenche automaticamente o ID gerado pelo banco no objeto e persiste atualizações de estado sem código repetitivo de `ResultSet` ou `PreparedStatement`.

---

## 8. Tecnologias e Dependências Maven

- **Java 21**
- **Maven**
- **Spring Boot 4.1.2** (`spring-boot-starter-webmvc`, `spring-boot-starter-validation`) — servidor embarcado, API REST, serialização JSON, validação de DTOs e injeção de dependências.
- **Spring Data JPA / Hibernate** (`spring-boot-starter-data-jpa`, `hibernate-community-dialects`) — mapeamento objeto-relacional (ORM), repositórios e dialeto `SQLiteDialect`.
- **SQLite** (`org.xerial:sqlite-jdbc:3.49.1.0`) — driver JDBC para banco relacional em arquivo local (`agroconecta.db`).
- **Springdoc OpenAPI / Swagger UI** (`springdoc-openapi-starter-webmvc-ui:3.0.2`) — interface interativa em `/swagger-ui.html` para explorar e testar os endpoints.
- **JUnit 5 / Mockito** (`spring-boot-starter-*-test`) — testes unitários e de integração.
- **Git e GitHub** — versionamento, branches e Pull Requests.

---

## 9. Como executar

```bash
git clone https://github.com/AlexCaitete/agroconecta-caruaru.git
cd agroconecta-caruaru/backend
./mvnw spring-boot:run
```

No Windows (PowerShell ou CMD):

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Na primeira execução, o arquivo `agroconecta.db` é criado automaticamente dentro da pasta `backend/`, com todas as tabelas e as 8 culturas iniciais de Caruaru.

- **URL base da API:** `http://localhost:8080/api`
- **Swagger UI:** `http://localhost:8080/swagger-ui.html`

### Exemplo rápido de fluxo (cadastro → matching → erro de regra)

1. Cadastrar produtor (`POST /api/usuarios`):

```json
{
    "nomeCompleto": "João da Silva",
    "telefone": "81999990001",
    "email": "joao@caruaru.br",
    "comunidadeBairro": "Sítio Peladas",
    "perfil": "PRODUTOR"
}
```

2. Cadastrar comprador (`POST /api/usuarios`):

```json
{
    "nomeCompleto": "Mercado Central Caruaru",
    "telefone": "81999990002",
    "email": "compras@mercadocentral.br",
    "comunidadeBairro": "Centro",
    "perfil": "COMPRADOR"
}
```

3. Cadastrar lote de plantio (`POST /api/lotes-plantio`) usando `culturaId: 2` (Milho Verde):

```json
{
    "produtorId": 1,
    "culturaId": 2,
    "nomeLote": "Lote Milho Safra 2026",
    "dataPlantio": "2026-10-01",
    "volumeEstimado": 500.0
}
```

4. Cadastrar demanda (`POST /api/demandas`):

```json
{
    "compradorId": 2,
    "culturaId": 2,
    "volumeNecessario": 500.0,
    "dataLimiteEntrega": "2027-02-01",
    "tipoDemanda": "COMERCIAL_PRIVADA",
    "observacoes": "Entrega na feira central"
}
```

5. Registrar matching (`POST /api/matchings`):

```json
{
    "lotePlantioId": 1,
    "demandaCompradorId": 1,
    "volumeAtendido": 500.0
}
```

6. Finalizar/confirmar matching (`POST /api/matchings/1/confirmar`).

---

## 10. Como executar os testes

```bash
cd backend
./mvnw test
```

No Windows:

```powershell
cd backend
.\mvnw.cmd test
```

Os testes utilizam um banco SQLite em memória isolado (`jdbc:sqlite:file:agroconecta_test?mode=memory&cache=shared`) para não alterar os dados do `agroconecta.db` principal.

---

## 11. Estrutura do projeto

```text
caruaru/
├── README.md
├── INSTRUCOES_AVALIACAO_U2.md
├── frontend/                              # Protótipo web (React/Vite — usado em outra disciplina)
└── backend/                               # API REST Back-End avaliada na Unidade 2
    ├── pom.xml
    ├── mvnw / mvnw.cmd
    └── src/
        ├── main/
        │   ├── java/br/com/agroconecta/caruaru/
        │   │   ├── CaruaruApplication.java
        │   │   ├── config/
        │   │   │   ├── InicializadorDadosCaruaru.java
        │   │   │   └── OpenApiConfig.java
        │   │   ├── controller/
        │   │   │   ├── CulturaCatalogoController.java
        │   │   │   ├── DemandaCompradorController.java
        │   │   │   ├── GlobalExceptionHandler.java
        │   │   │   ├── LotePlantioController.java
        │   │   │   ├── MatchingConexaoController.java
        │   │   │   └── UsuarioController.java
        │   │   ├── dto/
        │   │   │   ├── ErroResposta.java
        │   │   │   ├── NovaCulturaRequest.java
        │   │   │   ├── NovaDemandaRequest.java
        │   │   │   ├── NovoLotePlantioRequest.java
        │   │   │   ├── NovoMatchingRequest.java
        │   │   │   └── NovoUsuarioRequest.java
        │   │   ├── model/
        │   │   │   ├── CulturaCatalogo.java
        │   │   │   ├── DemandaComprador.java
        │   │   │   ├── LotePlantio.java
        │   │   │   ├── MatchingConexao.java
        │   │   │   ├── Usuario.java
        │   │   │   └── enums/
        │   │   │       ├── PerfilUsuario.java
        │   │   │       ├── StatusDemanda.java
        │   │   │       ├── StatusLotePlantio.java
        │   │   │       ├── StatusMatching.java
        │   │   │       └── TipoDemanda.java
        │   │   ├── repository/
        │   │   │   ├── CulturaCatalogoRepository.java
        │   │   │   ├── DemandaCompradorRepository.java
        │   │   │   ├── LotePlantioRepository.java
        │   │   │   ├── MatchingConexaoRepository.java
        │   │   │   └── UsuarioRepository.java
        │   │   └── service/
        │   │       ├── CulturaCatalogoService.java
        │   │       ├── DemandaCompradorService.java
        │   │       ├── LotePlantioService.java
        │   │       ├── MatchingConexaoService.java
        │   │       └── UsuarioService.java
        │   └── resources/
        │       ├── application.properties
        │       └── schema.sql
        └── test/
            ├── java/br/com/agroconecta/caruaru/
            │   ├── CaruaruApplicationTests.java
            │   ├── PersistenciaIntegracaoTest.java
            │   ├── controller/
            │   │   └── ApiRestIntegracaoTest.java
            │   └── service/
            │       ├── CulturaCatalogoServiceTest.java
            │       ├── DemandaCompradorServiceTest.java
            │       ├── LotePlantioServiceTest.java
            │       ├── MatchingConexaoServiceTest.java
            │       └── UsuarioServiceTest.java
            └── resources/
                └── application.properties
```

---

## 12. Histórico do desenvolvimento

1. **Setup inicial:** criação do projeto Spring Boot + Maven + configuração do SQLite e dialeto Hibernate (`main` e `develop`, PR #1).
2. **Modelagem e persistência:** criação das entidades JPA, enums, repositórios `JpaRepository` e carga inicial de culturas (`feature/modelo-dados-sqlite-alex`, PR #2).
3. **Previsão de safra:** implementação inicial do cálculo de previsão de colheita e CRUD de lotes (`feat/sergio-previsao-safra`, PR #3).
4. **Documentação interativa da API:** configuração do Swagger / OpenAPI (`test/jonatas-integracao-api`, PR #5).
5. **Adequação ao escopo da Unidade 2:** consolidação das 5 entidades principais, remoção de autenticação/JWT fora do escopo, padronização das camadas (`controller`, `dto`, `service`, `repository`, `model`), implementação do motor de matching, suíte de testes JUnit e documentação completa no `README.md`.
6. **Evolução colaborativa da API e cobertura de testes (PRs #8, #9, #10 e #11):** testes de integração HTTP com `MockMvc` e anotações Swagger (Jonatas Lima), padronização de `ErroResposta`, filtro de culturas por nome e testes de `CulturaCatalogoService` (Nildson Nascimento), consultas por produtor/comprador, sugestões de matching, encerramento de demandas e testes de `DemandaCompradorService` (João Vitor Moreira dos Santos), e gestão de usuários ativos/desativação, regra de remoção segura e testes de `UsuarioService` (Arielle Domingos).
7. **Organização final do repositório:** separação em diretórios independentes (`backend/` para a API REST da Unidade 2 e `frontend/` para o protótipo web de disciplina paralela), revisão final da documentação e validação dos 31 testes automatizados.

---

## 13. Participação dos integrantes

| Integrante                    | Contribuições                                                                                                                |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Alex Alves Caitete            | Setup Spring Boot + SQLite/Hibernate, modelagem de entidades/repositórios, motor de matching, testes e README                |
| Arielle Domingos              | Gestão de usuários ativos, desativação, regra de integridade na remoção, `UsuarioServiceTest` e atualização do README        |
| João Vitor Moreira dos Santos | Consultas por produtor/comprador, sugestões de matching, encerramento de demandas e `DemandaCompradorServiceTest`            |
| Jonatas Lima                  | Configuração do Swagger/OpenAPI, anotações dos endpoints e testes de integração HTTP (`ApiRestIntegracaoTest` com `MockMvc`) |
| Luiz Sérgio Ribeiro Pereira   | Regra de previsão automática de colheita e módulo inicial de lotes de plantio                                                |
| Mateus Mesquita               | Interface web React/Vite (organizada na pasta `frontend/`, utilizada em disciplina paralela, fora do escopo da U2)           |
| Nildson Nascimento            | Padronização global de erros (`ErroResposta` / `GlobalExceptionHandler`), filtro de culturas por nome e `CulturaCatalogoServiceTest` |

---

## 14. Uso de Inteligência Artificial

- **Ferramentas utilizadas:**
    - Google Antigravity: assistente de programação com IA.
    - ChatGPT: utilizado como apoio para esclarecer dúvidas técnicas, orientar a implementação das funcionalidades de usuários e auxiliar na criação e validação dos testes.
- **Finalidade:** análise de aderência do repositório às instruções da Unidade 2, apoio na refatoração das camadas (`dto`, `service`, `controller`), geração inicial dos testes JUnit e estruturação do `README.md`.
- **Prompts principais utilizados:**
    - _"Analise o que já foi feito no projeto comparando com as instruções da Unidade 2, identifique o que precisa mudar, o que aproveitar e o que ainda falta."_
    - _"Reorganize o backend mantendo JpaRepository e incluindo Usuario (produtor e comprador), remova segurança/JWT e entidades fora do escopo."_
- **Revisão e adaptação:** todo o código sugerido foi revisado pelo grupo quanto às regras de negócio do domínio AgroConecta Caruaru, validações HTTP, persistência no SQLite e execução dos testes automatizados via `mvnw test`.
