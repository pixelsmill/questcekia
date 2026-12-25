import Anthropic from '@anthropic-ai/sdk';
import { defineSecret, defineString } from 'firebase-functions/params';

export const ANTHROPIC_API_KEY = defineSecret('ANTHROPIC_API_KEY');
/** Modèle réglable au déploiement (fichier functions/.env ou question de la CLI), Haiku récent par défaut. */
export const MODELE_CLAUDE = defineString('MODELE_CLAUDE', { default: 'claude-haiku-5-5' });

/** Une réponse au format demandé, ou une erreur. */
export async function demander<T>(
  system: string,
  contenu: string,
  schema: Record<string, unknown>,
): Promise<T> {
  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY.value() });
  const message = await client.messages
    .stream({
      model: MODELE_CLAUDE.value(),
      max_tokens: 32_000,
      output_config: { effort: 'high', format: { type: 'json_schema', schema } },
      system,
      messages: [{ role: 'user', content: contenu }],
    })
    .finalMessage();
  if (message.stop_reason !== 'end_turn') {
    throw new Error(`Réponse de Claude inutilisable (${message.stop_reason}).`);
  }
  const json = message.content.map((bloc) => (bloc.type === 'text' ? bloc.text : '')).join('');
  return JSON.parse(json) as T;
}
