import React from 'react';
import { ArrowLeft, Mail, Shield, FileText } from 'lucide-react';
import { getDisplayDomain } from '../config/brand.js';

export default function LegalPages({ page, onBack, onOpenSuggest }) {
  return (
    <div className="stack-lg">
      <div className="row-between">
        <button className="btn btn-secondary btn-sm" onClick={onBack}>
          <ArrowLeft size={15} />
          Voltar à Voltinha
        </button>
      </div>

      {page === 'privacy' && (
        <article className="card stack-md">
          <div className="row">
            <Shield size={22} color="var(--azulejo)" />
            <h1 style={{ fontSize: '1.75rem' }}>Política de Privacidade & Cookies</h1>
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--ink-soft)' }}>
            Última atualização: 27 de dezembro de 2026 · {getDisplayDomain()}
          </p>

          <section className="stack-sm">
            <h2 style={{ fontSize: '1.15rem' }}>1. O que coletamos</h2>
            <p style={{ color: 'var(--ink-muted)' }}>
              A <strong>Voltinha Brasil</strong> pode ser jogada gratuitamente todos os dias sem criar conta. Se você optar por entrar com sua conta Google, salvamos apenas os dados mínimos necessários para sincronizar seu progresso entre dispositivos: identificador único de conta, endereço de e-mail, apelido escolhido, estado (opcional), histórico de jornadas concluídas, sequência diária, dias de descanso e participação em ligas.
            </p>
          </section>

          <section className="stack-sm">
            <h2 style={{ fontSize: '1.15rem' }}>2. Estatísticas agregadas e anônimas</h2>
            <p style={{ color: 'var(--ink-muted)' }}>
              Contabilizamos de forma agregada e anônima quantos jogadores deram cada resposta em cada pergunta para apresentar estatísticas da comunidade (<em>"O que o Brasil disse"</em> e porcentagens de raridade). Nunca vendemos dados pessoais a terceiros.
            </p>
          </section>

          <section className="stack-sm">
            <h2 style={{ fontSize: '1.15rem' }}>3. Publicidade e Cookies (Google AdSense)</h2>
            <p style={{ color: 'var(--ink-muted)' }}>
              Para manter a Voltinha Brasil gratuita, podemos exibir anúncios discretos pelo <strong>Google AdSense</strong> exclusivamente fora do tempo de jogo (tela de resultados finais e arquivo). O Google e parceiros terceiros podem usar cookies ou identificadores para exibir anúncios com base em suas visitas a este ou outros sites. Você pode desativar a publicidade personalizada a qualquer momento nas{' '}
              <a href="https://adssettings.google.com/" target="_blank" rel="noopener noreferrer">
                Configurações de Anúncios do Google
              </a>
              .
            </p>
          </section>

          <section className="stack-sm">
            <h2 style={{ fontSize: '1.15rem' }}>4. Seus direitos (LGPD)</h2>
            <p style={{ color: 'var(--ink-muted)' }}>
              Nos termos da Lei Geral de Proteção de Dados (LGPD), você pode solicitar a consulta, correção ou exclusão completa da sua conta e histórico enviando um e-mail para{' '}
              <a href="mailto:nunoserrapedro@gmail.com">nunoserrapedro@gmail.com</a>.
            </p>
          </section>
        </article>
      )}

      {page === 'terms' && (
        <article className="card stack-md">
          <div className="row">
            <FileText size={22} color="var(--azulejo)" />
            <h1 style={{ fontSize: '1.75rem' }}>Termos de Uso</h1>
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--ink-soft)' }}>
            Última atualização: 27 de dezembro de 2026 · {getDisplayDomain()}
          </p>

          <section className="stack-sm">
            <h2 style={{ fontSize: '1.15rem' }}>1. Natureza do jogo</h2>
            <p style={{ color: 'var(--ink-muted)' }}>
              A Voltinha Brasil é um jogo diário gratuito de cultura geral e trivia brasileira disponibilizado para entretenimento pessoal e social. As listas de respostas aceitas e suas respectivas raridades são curadas editorialmente e podem ser expandidas após revisões da comunidade (<em>"Isso devia contar"</em>).
            </p>
          </section>

          <section className="stack-sm">
            <h2 style={{ fontSize: '1.15rem' }}>2. Jogo justo & Conduta</h2>
            <p style={{ color: 'var(--ink-muted)' }}>
              Os usuários se comprometem a escolher apelidos e nomes de ligas respeitosos e a não usar automações, scripts ou exploração de APIs para manipular classificações públicas ou privadas. Reservamo-nos o direito de remover apelidos ofensivos ou pontuações obtidas de forma abusiva.
            </p>
          </section>

          <section className="stack-sm">
            <h2 style={{ fontSize: '1.15rem' }}>3. Sugestões da comunidade</h2>
            <p style={{ color: 'var(--ink-muted)' }}>
              Ao enviar ideias de perguntas ou pedidos de revisão de respostas, você concede à Voltinha Brasil permissão não exclusiva para editar, publicar e usar essas perguntas no jogo (com crédito opcional do primeiro nome e estado informados).
            </p>
          </section>

          <section className="stack-sm">
            <h2 style={{ fontSize: '1.15rem' }}>4. Disponibilidade</h2>
            <p style={{ color: 'var(--ink-muted)' }}>
              O serviço é fornecido "como está", sem garantias de disponibilidade ininterrupta. Podemos atualizar recursos, rotas, regras ou listas de respostas a qualquer momento.
            </p>
          </section>
        </article>
      )}

      {page === 'contact' && (
        <article className="card stack-md">
          <div className="row">
            <Mail size={22} color="var(--azulejo)" />
            <h1 style={{ fontSize: '1.75rem' }}>Contato & Parcerias</h1>
          </div>
          <p style={{ color: 'var(--ink-muted)' }}>
            Tem uma dúvida, encontrou um erro, quer sugerir uma pergunta ou conversar sobre parcerias e patrocínios para a Voltinha Brasil? Adoramos ouvir a comunidade!
          </p>

          <div className="grid-2">
            <div className="card-subtle stack-sm">
              <strong>E-mail geral & Parcerias</strong>
              <p style={{ fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
                Escreva diretamente para dúvidas, imprensa, solicitações LGPD ou parcerias:
              </p>
              <a href="mailto:nunoserrapedro@gmail.com" className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start' }}>
                <Mail size={15} />
                nunoserrapedro@gmail.com
              </a>
            </div>

            <div className="card-subtle stack-sm">
              <strong>Ideias de perguntas & Respostas faltando</strong>
              <p style={{ fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
                Se uma resposta certa não contou durante o jogo, clique em <em>"Isso devia contar"</em> na hora. Para novas ideias de perguntas:
              </p>
              <button className="btn btn-terracotta btn-sm" style={{ alignSelf: 'flex-start' }} onClick={onOpenSuggest}>
                Sugerir uma pergunta
              </button>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}
