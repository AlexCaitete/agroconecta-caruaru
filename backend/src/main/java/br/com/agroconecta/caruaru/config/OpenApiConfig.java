package br.com.agroconecta.caruaru.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI agroConectaOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("AgroConecta Caruaru API")
                        .version("1.0.0")
                        .description(
                                "API REST da plataforma AgroConecta Caruaru, " +
                                        "que conecta produtores agrícolas e compradores. " +

                                        "A API está organizada nos seguintes módulos: " +

                                        "Usuários: gerenciamento dos produtores e compradores cadastrados na plataforma. " +

                                        "Culturas: gerenciamento do catálogo de culturas agrícolas. " +

                                        "Lotes de Plantio: cadastro e acompanhamento dos lotes de produção agrícola. " +

                                        "Demandas: gerenciamento das necessidades de compra dos compradores. " +

                                        "Matchings: conexão entre lotes de plantio e demandas compatíveis, " +
                                        "considerando cultura, prazo de entrega e volume disponível."
                        )
                );
    }
}
