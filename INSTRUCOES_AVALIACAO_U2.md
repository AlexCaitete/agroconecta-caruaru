# Projeto de Avaliação: Unidade 2
## API REST, SQLite e Hibernate

- Formato: individual ou grupo de até 7 participantes
- Prazo: 09/12/2026
- Entrega: repositório público no GitHub + apresentação curta
- Unidade: 2

## 1. Contexto

Na primeira unidade, vocês construíram aplicações Back-End em Java puro, organizadas em camadas, com regras de negócio nos Services, dados em memória e testes com JUnit.

Na segunda unidade, o projeto de exemplo da disciplina, o BikePE (bicicletas, clientes e aluguéis), continuou evoluindo em três passos.

As funcionalidades passaram a ser expostas como API REST: rotas HTTP, JSON, códigos de status e DTOs de entrada, como o `NovaBicicletaRequest`.

Os dados deixaram de ficar em `ArrayList` e passaram para um banco SQLite, acessado com JDBC: bicicletas e clientes migraram para o banco; os aluguéis continuaram em memória.

Por fim, a persistência evoluiu para Hibernate: as classes passaram a ser mapeadas como entidades e o framework assumiu a gravação, a consulta, a atualização e a remoção.

Ao longo das aulas, trabalhamos:

- métodos HTTP, rotas, parâmetros de caminho e corpo de requisição;
- JSON como formato de troca de dados e códigos de status HTTP;
- DTOs de entrada;
- banco relacional SQLite e o arquivo local `bikepe.db`;
- JDBC tradicional: `DriverManager`, `PreparedStatement`, `ResultSet`, `executeQuery()`, `executeUpdate()`, `try-with-resources` e recuperação de IDs gerados pelo banco;
- mapeamento objeto-relacional: entidades, identificadores gerados, colunas e operações de persistência com Hibernate;
- a comparação entre escrever SQL e mapear classes.

Este projeto é a avaliação prática da Unidade 2. O objetivo é demonstrar que vocês conseguem disponibilizar as operações de um sistema por API REST e trocar a persistência em memória por um banco de dados real, mantendo a organização em camadas; não é construir uma aplicação comercial completa.

## 2. Desafio

Cada aluno individualmente ou cada grupo deverá desenvolver uma aplicação Back-End em Java, utilizando Spring Boot, capaz de resolver um problema de negócio simples, com API REST e persistência em banco de dados. Vocês podem evoluir o sistema que fizeram na Unidade 1 ou começar um projeto novo (ver seção 3).

O sistema deverá possuir:

1. entidades de domínio;
2. regras de negócio;
3. organização em camadas;
4. API REST com rotas, JSON e DTOs;
5. banco de dados SQLite;
6. persistência com Hibernate;
7. IDs gerados pelo banco de dados;
8. dados que sobrevivem à reinicialização da aplicação;
9. gerenciamento de dependências com Maven;
10. utilização do Spring Boot com injeção de dependências;
11. Controllers;
12. Services;
13. Repositories;
14. testes automatizados com JUnit;
15. documentação completa no README;
16. histórico de desenvolvimento no Git/GitHub.

## 3. Tema

Cada aluno individualmente ou cada grupo escolhe o próprio problema de negócio. Há duas possibilidades:

- evoluir o sistema da Unidade 1 de vocês: o tema continua, as operações passam a ser expostas como API REST e os repositórios ganham persistência real;
- escolher um tema novo.

Em qualquer caso, o problema precisa ser simples e caber no tempo disponível, com:

- aproximadamente 3 a 5 entidades principais;
- no mínimo duas entidades de cadastro, no papel de Bicicleta e Cliente;
- no mínimo uma entidade de fluxo, no papel de Aluguel, que representa uma operação entre entidades de cadastro e muda o estado de uma delas;
- regras de negócio claras e verificáveis.

A definição do tema deve vir antes do início do desenvolvimento. Descrevam o problema, as entidades e algumas regras de negócio em até 1 página.

Os exemplos deste documento usam o cenário de aluguel de bicicletas trabalhado em aula. Por isso, o tema de vocês não pode ser esse: os exemplos servem para mostrar como a persistência, a API e as regras se encaixam, e vocês devem fazer o mesmo com o tema que escolherem.

## 4. Nível de complexidade

O projeto deve ser compatível com o conteúdo trabalhado na Unidade 2 e com o tempo disponível até 09/12. Não é necessário criar uma aplicação grande.

Diferente da Unidade 1, o banco de dados agora faz parte da avaliação.

Um bom projeto terá:

- aproximadamente 3 a 5 entidades principais;
- regras de negócio claras;
- Services com responsabilidades bem definidas;
- Repositories com implementação persistente;
- Controllers REST;
- banco SQLite criado na inicialização;
- testes das principais regras;
- código organizado.

## 5. Tecnologias obrigatórias

O projeto deverá utilizar:

- Java 21
- Maven
- Spring Boot
- SQLite
- Hibernate
- JUnit
- Git
- GitHub

A persistência deverá ser feita em um banco SQLite local, com Hibernate como mecanismo de acesso, na forma de integração trabalhada em aula.

## 6. Tecnologias não recomendadas nesta avaliação

Os itens abaixo não são necessários e não devem substituir os conceitos trabalhados:

- PostgreSQL;
- MySQL;
- MongoDB;
- outras camadas de persistência que não a trabalhada em aula;
- Docker;
- APIs externas;
- autenticação;
- JWT;
- frameworks adicionais para substituir a implementação das regras.

O foco desta avaliação é demonstrar o domínio dos conteúdos trabalhados na U2.

## 7. Arquitetura obrigatória

A aplicação deverá seguir uma separação de responsabilidades semelhante a:

```text
src/
└── main/
    └── java/
        └── com/
            └── exemplo/
                └── projeto/
                    │
                    ├── Main.java
                    │
                    ├── controller/
                    │   ├── ...
                    │   └── ...
                    │
                    ├── model/
                    │   ├── ...
                    │   └── ...
                    │
                    ├── repository/
                    │   ├── ...
                    │   └── ...
                    │
                    └── service/
                        ├── ...
                        └── ...
```

A separação deve representar responsabilidades reais.

### Controller

Responsável por receber as requisições HTTP, capturar parâmetros e corpo, acionar os Services e devolver as respostas em JSON. O Controller não concentra regras de negócio nem conhece a persistência.

### Service

Responsável pelas regras de negócio e pela coordenação das operações.

### Repository

Responsável pelo acesso aos dados persistidos, através de implementações com Hibernate. O Repository não concentra regras de negócio.

### Model

Representa as entidades do domínio, mapeadas para as tabelas do banco.

### Main

Responsável pela inicialização da aplicação Spring Boot.

## 8. Injeção de dependências

As dependências entre as camadas deverão ser fornecidas pelo Spring.

Por exemplo:

```java
@Service
public class ExemploService {

    private final ExemploRepository repository;

    public ExemploService(
            ExemploRepository repository
    ) {
        this.repository = repository;
    }
}
```

A utilização de `new` para criar manualmente Services e Repositories no fluxo principal da aplicação deverá ser evitada.

O objetivo é demonstrar o conceito de injeção de dependência trabalhado em aula.

## 9. Repository e persistência com Hibernate

O contrato do Repository continua no formato da Unidade 1. O que muda é a implementação: em vez de `ArrayList`, os dados passam a ficar no banco, e o Hibernate cuida de gravar, consultar, atualizar e remover.

Exemplo de contrato:

```java
public interface ExemploRepository {

    void salvar(Exemplo exemplo);

    List<Exemplo> listar();

    Exemplo buscarPorId(Long id);

    void atualizar(Exemplo exemplo);

    void remover(Long id);
}
```

A implementação persistente terá a forma geral de:

```java
@Repository
public class ExemploRepositoryHibernate
        implements ExemploRepository {

    // operações com Hibernate,
    // na forma de integração trabalhada em aula
}
```

O objetivo é o mesmo da Unidade 1: o Service conhece o contrato e não conhece os detalhes do armazenamento. Trocar a implementação não pode obrigar o Service a mudar.

As entidades persistidas deverão ser mapeadas com as anotações trabalhadas em aula (`@Entity`, `@Id`, `@GeneratedValue`, `@Column` e equivalentes), com o identificador gerado pelo banco.

Quando uma operação de fluxo mudar o estado de uma entidade persistida (alugar uma bicicleta, por exemplo), a mudança precisa ser gravada no banco. Com a persistência em memória da Unidade 1, bastava alterar o objeto; agora, se a alteração não for persistida, o estado antigo volta na próxima execução.

## 10. Banco de dados e escopo de persistência

O banco será SQLite, em arquivo local no estilo do `bikepe.db` usado em aula, com nome compatível com o projeto de vocês.

- As tabelas devem ser criadas automaticamente na inicialização, no estilo do `CREATE TABLE IF NOT EXISTS` trabalhado em aula. Ninguém deveria precisar montar o banco manualmente para executar o projeto.
- Os identificadores são gerados pelo banco. Não usem contadores manuais de ID no Controller, no Service ou no Repository.
- Depois de reiniciar a aplicação, os dados cadastrados precisam continuar lá. Isso será demonstrado na apresentação.

Devem ser persistidas com Hibernate, obrigatoriamente, as entidades de cadastro (as equivalentes a Bicicleta e Cliente).

A entidade de fluxo (a equivalente a Aluguel) pode permanecer em memória, como aconteceu na etapa didática do BikePE. Se vocês mantiverem essa entidade em memória, o README deverá explicar o que acontece com os registros ativos quando a aplicação reinicia.

Persistir também a entidade de fluxo conta como diferencial. Nesse caso, as referências a outras entidades podem ser colunas simples de identificador, no estilo de `cliente_id` e `bicicleta_id`; relacionamentos ORM completos não são obrigatórios.

## 11. API REST

A interface da aplicação deverá ser uma API REST: operações expostas por rotas HTTP, com dados em JSON.

Para cada entidade de cadastro persistida, a API deverá oferecer, no mínimo:

| Operação | Método | Rota ilustrativa |
|---|---|---|
| Listar | GET | `/api/bicicletas` |
| Buscar por id | GET | `/api/bicicletas/{id}` |
| Cadastrar | POST | `/api/bicicletas` |
| Remover | DELETE | `/api/bicicletas/{id}` |

Deverá existir também, no mínimo, uma consulta com filtro (equivalente a listar bicicletas disponíveis), com os recursos de consulta trabalhados em aula.

A operação de fluxo também deverá estar exposta por HTTP, no estilo de:

| Operação | Método | Rota ilustrativa |
|---|---|---|
| Registrar aluguel | POST | `/api/alugueis` |
| Finalizar aluguel | POST | `/api/alugueis/{id}/devolucao` |

Adaptem as rotas e os nomes ao tema de vocês. Não é obrigatório um endpoint de edição direta (PUT/PATCH): as mudanças de estado acontecem pelas operações de fluxo.

### DTO

O cadastro deverá receber um DTO de entrada, no estilo do `NovaBicicletaRequest` trabalhado em aula. O Controller extrai os dados do DTO e repassa ao Service; a entidade de domínio não recebe o corpo HTTP diretamente.

### Respostas

Usem códigos de status coerentes (200, 201, 404 e os equivalentes). Quando uma regra de negócio impedir a operação, a resposta deve indicar o problema; a API não pode devolver sucesso para uma operação que não aconteceu.

## 12. Regras de negócio

O projeto deverá possuir pelo menos 5 regras de negócio claramente identificáveis.

As regras precisam estar implementadas no local adequado, preferencialmente nos Services ou nas próprias entidades quando fizer sentido. Não basta escrever as regras no README: elas precisam existir no código e ser verificáveis.

Pelo menos duas regras devem estar ligadas à operação de fluxo (à operação que equivale ao aluguel).

### Exemplo

Uma regra:

> Uma bicicleta já alugada não pode ser alugada novamente.

Deverá resultar em comportamento equivalente a:

```java
if (!bicicleta.estaDisponivel()) {
    throw new IllegalStateException(
            "A bicicleta já está alugada."
    );
}
```

## 13. Testes automatizados

O projeto deverá possuir testes utilizando JUnit.

Cada grupo deverá implementar pelo menos 5 testes automatizados relevantes.

Os testes devem verificar comportamentos do sistema, e não apenas executar métodos sem verificar resultados.

É obrigatório que exista pelo menos:

- 1 teste de comportamento válido;
- 2 testes de regras de negócio;
- 1 teste de situação inválida/exceção;
- 1 teste adicional escolhido pelo grupo.

O teste adicional pode, por exemplo, cadastrar uma entidade, buscar de volta pelo identificador e conferir os dados.

### Exemplo

```java
@Test
void naoDevePermitirAlugarBicicletaJaAlugada() {

    bicicleta.alugar();

    assertThrows(
            IllegalStateException.class,
            bicicleta::alugar
    );
}
```

Os testes deverão ser executáveis através do Maven:

```bash
mvn test
```

O README deverá informar como executar os testes.

## 14. Maven e dependências

O projeto deverá possuir um `pom.xml` corretamente configurado.

As dependências utilizadas deverão ser declaradas pelo Maven, incluindo as novas desta unidade (driver do SQLite e integração com Hibernate). Não entregue bibliotecas `.jar` manualmente dentro do projeto para substituir o gerenciamento de dependências.

O README deverá informar as principais dependências utilizadas e sua finalidade.

## 15. Git e GitHub: requisito obrigatório

A entrega deverá ser realizada através de um repositório público no GitHub.

O histórico do Git fará parte da avaliação.

### Grupos

Todos os participantes deverão possuir participação registrada no histórico do projeto. Cada integrante deverá realizar commits utilizando sua própria conta do GitHub.

O professor poderá utilizar o histórico do repositório para verificar a participação dos integrantes.

## 16. Branches

O desenvolvimento deverá utilizar branches. Não façam todo o projeto diretamente em uma única branch.

Exemplo:

```text
main
│
├── feature/modelos
├── feature/repositorios
├── feature/persistencia
├── feature/api
└── feature/testes
```

Os nomes das branches podem ser diferentes. O importante é demonstrar que houve organização do desenvolvimento.

## 17. Commits

Os commits deverão representar etapas reais do desenvolvimento.

Evitem um único commit como:

```text
final
```

ou:

```text
projeto pronto
```

Exemplos de commits adequados:

```text
feat: mapeia entidade Bicicleta com Hibernate
feat: implementa BicicletaRepository com persistência
feat: cria rotas de cadastro e listagem de bicicletas
feat: adiciona regra de aluguel
test: adiciona testes do BicicletaService
docs: atualiza README
```

Não é obrigatório utilizar exatamente esse padrão de mensagens. O importante é que o histórico seja compreensível.

## 18. Pull Requests

Não é obrigatório utilizar Pull Requests para todas as alterações.

Entretanto, grupos que utilizarem Pull Requests poderão registrá-los no histórico do projeto como evidência adicional de organização do trabalho.

## 19. README.md: obrigatório

O README deverá ser completo. Não será suficiente escrever apenas "Projeto desenvolvido para a disciplina."

O README deverá conter, no mínimo:

### 19.1 Identificação

- nome do projeto;
- nome dos participantes;
- turma;
- disciplina.

### 19.2 Descrição

Explique:

- qual problema o sistema resolve;
- quem utilizaria o sistema;
- qual é o objetivo da aplicação.

### 19.3 Funcionalidades

Liste as funcionalidades implementadas.

### 19.4 Regras de negócio

Liste as principais regras implementadas.

### 19.5 Arquitetura

Explique:

```text
Controller
    ↓
Service
    ↓
Repository
    ↓
Banco de dados
```

Explique brevemente a responsabilidade de cada camada e onde o Hibernate entra.

### 19.6 Persistência

Explique:

- quais entidades são persistidas e quais ficam em memória;
- onde fica o arquivo do banco;
- como as tabelas são criadas na inicialização;
- o que acontece com os registros da entidade de fluxo quando a aplicação reinicia.

### 19.7 JDBC e Hibernate

Inclua uma comparação curta, com as palavras de vocês, entre o acesso com JDBC visto em aula e a persistência com Hibernate. O que muda para quem programa? Escrever SQL, preparar comandos e mapear linhas manualmente é diferente de mapear classes e deixar o framework cuidar da persistência; expliquem essa diferença com base no que foi trabalhado em aula.

### 19.8 Tecnologias

Exemplo:

```text
Java 21
Maven
Spring Boot
SQLite
Hibernate
JUnit
Git
GitHub
```

### 19.9 Como executar

Explique passo a passo:

```bash
git clone ...
cd ...
mvn spring-boot:run
```

Adapte os comandos ao projeto e informem que o banco é criado na primeira execução.

### 19.10 Como executar os testes

Exemplo:

```bash
mvn test
```

### 19.11 Estrutura do projeto

Inclua a árvore de diretórios.

### 19.12 Histórico do desenvolvimento

Explique brevemente como o projeto foi desenvolvido. Exemplo:

- modelagem;
- criação das entidades e mapeamento;
- repositórios com persistência;
- API REST;
- testes;
- documentação.

### 19.13 Participação dos integrantes

Explique resumidamente o que cada integrante desenvolveu. Exemplo:

| Integrante | Contribuições |
|---|---|
| Aluno 1 | Model + Repository |
| Aluno 2 | Services |
| Aluno 3 | Controllers |
| Aluno 4 | Testes |
| Aluno 5 | Documentação |

## 20. Uso de Inteligência Artificial

A utilização de ferramentas de IA é permitida. Utilizar IA não elimina a responsabilidade de compreender o código entregue.

Durante a apresentação, qualquer integrante poderá ser questionado sobre:

- classes desenvolvidas;
- regras de negócio;
- dependências;
- arquitetura;
- funcionamento do Service;
- funcionamento do Repository;
- mapeamento das entidades e configuração do banco;
- testes;
- decisões tomadas durante o desenvolvimento.

Se uma ferramenta de IA tiver sido utilizada de forma relevante, o grupo deverá registrar isso no README, incluindo:

- ferramenta utilizada;
- finalidade;
- prompts;
- como o código gerado foi revisado/adaptado.

## 21. O que não será avaliado

Não serão considerados diferenciais necessários para esta avaliação:

- interface gráfica;
- design visual;
- deploy;
- autenticação;
- APIs externas;
- Docker;
- relacionamentos ORM complexos (cascatas, lazy/eager);
- transações explícitas (`@Transactional`, commit, rollback);
- cache;
- ferramentas de migração de banco;
- arquitetura excessivamente complexa.

## 22. Apresentação

A apresentação acontecerá no dia 09/12/2026, junto com a entrega.

Cada indivíduo/grupo deverá realizar uma apresentação curta e objetiva.

Sugestão de estrutura:

### 1. Problema

Qual problema o sistema resolve?

### 2. Solução

O que foi desenvolvido?

### 3. Demonstração

Mostrar rapidamente a aplicação funcionando: um cadastro, uma operação de fluxo, uma regra de negócio impedindo uma operação inválida e a prova da persistência (reiniciar a aplicação e mostrar que os dados continuam).

### 4. Arquitetura

Explicar:

```text
Controller
    ↓
Service
    ↓
Repository
    ↓
Banco de dados
```

### 5. Testes

Mostrar pelo menos um teste e explicar o que ele verifica.

### 6. JDBC e Hibernate

Explicar, com as palavras de vocês, a diferença entre o acesso com JDBC e a persistência com Hibernate.

### 7. GitHub

Mostrar o repositório e o histórico de desenvolvimento.

## 23. Regra mais importante

O objetivo não é entregar o maior sistema: é demonstrar que vocês conseguem aplicar, de forma organizada, os conceitos de Back-End estudados na Unidade 2.

Uma aplicação pequena que vocês conseguem explicar, executar, testar e defender durante a apresentação vale mais, para esta avaliação, do que uma aplicação cheia de tecnologias que vocês não conseguem explicar.
