# API no Render

A API Java roda como **Web Service** do Render, a partir da mesma imagem privada que a CI publica no GHCR a cada merge na `main` (`ghcr.io/erickgustavo2025/estantegil-api:main`). O banco é o Neon da Vercel e o site, a Vercel (veja [VERCEL.md](VERCEL.md)).

## Criar o serviço

1. **New → Web Service → Existing Image**, imagem `ghcr.io/erickgustavo2025/estantegil-api:main`.
2. **Credential → Add credential:** registro GitHub, usuário `erickgustavo2025` e um token clássico só com `read:packages` (quem cola o token é você; ele não vai para arquivo nenhum).
3. Nome `estantegil-api`, região **Virginia (US East)**, perto do Neon, e plano **Free**.
4. Variáveis:

   | Variável | Valor |
   | --- | --- |
   | `DATABASE_URL` | o valor de `DATABASE_URL_UNPOOLED` do Neon (Vercel → Storage → estantegildb → `.env.local`) |
   | `CORS_ALLOWED_ORIGINS` | `https://estantegil.vercel.app,http://localhost` |
   | `APP_PUBLIC_URL` | `https://estantegil.vercel.app` |
   | `JAVA_TOOL_OPTIONS` | `-Xmx220m -Xss512k -XX:+UseSerialGC -XX:MaxMetaspaceSize=160m -XX:ReservedCodeCacheSize=48m -XX:TieredStopAtLevel=1` |

   O plano grátis tem 512 MB; os limites de `JAVA_TOOL_OPTIONS` mantêm a JVM abaixo disso. A porta vem do Render em `PORT`, que a API já lê. **Não** defina `SPRING_PROFILES_ACTIVE` nem `DEMO_RESET_TOKEN`.
5. **Advanced → Health Check Path:** `/actuator/health`.

Ao subir, o Flyway cria as tabelas no Neon. A primeira conta da equipe pode vir de `BOOTSTRAP_STAFF_EMAIL` e `BOOTSTRAP_STAFF_PASSWORD` (apague-as depois do primeiro login) ou de um SQL aplicado direto no banco.

## Atualizar

O Render não puxa a imagem sozinho. Depois de um merge na `main` (e do workflow **Imagens** terminar), use **Manual Deploy → Deploy latest reference** no serviço, ou o **Deploy Hook** dele.

## Limites do plano grátis

- O serviço dorme depois de 15 minutos sem acesso. O primeiro pedido depois disso acorda a API e leva perto de um minuto; abra o site um pouco antes de uma apresentação.
- 750 horas por mês de serviço ligado, somando os serviços grátis da conta.
- Sem disco persistente, o que não importa aqui: os dados ficam no Neon.
