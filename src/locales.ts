export const languages = ["en", "pt-BR", "pt-PT", "es", "fr", "it"];
export const labels: Record<string, string[]> = {};
for (const row of `
candidate|Candidate|Candidato|Candidato|Candidato|Candidat|Candidato
blocked|A previously passing test failed. The regression gate blocked this update.|Um teste que passava falhou. A regressão bloqueou a atualização.|Um teste antes aprovado falhou. A regressão bloqueou a atualização.|Una prueba antes superada falló. La regresión bloqueó la actualización.|Un test qui passait a échoué. La régression a bloqué la mise à jour.|Un test prima superato è fallito. La regressione ha bloccato l’aggiornamento.
inspect|Inspect checks|Ver verificações|Ver verificações|Ver comprobaciones|Voir les vérifications|Vedi verifiche
previous|Previous output|Saída anterior|Resultado anterior|Salida anterior|Sortie précédente|Risposta precedente
report|Skill Quality Report|Relatório de qualidade|Relatório de qualidade|Informe de calidad|Rapport de qualité|Rapporto di qualità
overview|Overview|Visão geral|Resumo|Resumen|Aperçu|Panoramica
scenarios|Scenarios|Cenários|Cenários|Escenarios|Scénarios|Scenari
safety|Safety|Segurança|Segurança|Seguridad|Sécurité|Sicurezza
models|Models|Modelos|Modelos|Modelos|Modèles|Modelli
score|Quality score|Nota de qualidade|Pontuação de qualidade|Puntuación de calidad|Score de qualité|Punteggio qualità
pass|Passed|Aprovado|Aprovado|Aprobado|Réussi|Superato
fail|Failed|Reprovado|Reprovado|Fallido|Échec|Fallito
accuracy|Scenario accuracy|Precisão dos cenários|Precisão dos cenários|Precisión por escenario|Précision des scénarios|Precisione degli scenari
compatibility|Target compatibility|Compatibilidade dos alvos|Compatibilidade dos destinos|Compatibilidad de destinos|Compatibilité des cibles|Compatibilità dei sistemi
regressions|Regressions|Regressões|Regressões|Regresiones|Régressions|Regressioni
comparison|Model comparison|Comparação de modelos|Comparação de modelos|Comparación de modelos|Comparaison des modèles|Confronto dei modelli
model|Model|Modelo|Modelo|Modelo|Modèle|Modello
latency|Mean time|Tempo médio|Tempo médio|Tiempo medio|Durée moyenne|Tempo medio
tokens|Total tokens|Total de tokens|Total de tokens|Tokens totales|Total de jetons|Token totali
replay|Replay|Reprodução|Reprodução|Reproducción|Relecture|Riproduzione
live|Live|Ao vivo|Em direto|En vivo|En direct|Dal vivo
all|All results|Todos os resultados|Todos os resultados|Todos los resultados|Tous les résultats|Tutti i risultati
filter|Failures only|Apenas falhas|Apenas falhas|Solo fallos|Échecs seuls|Solo errori
search|Find a scenario|Buscar cenário|Procurar cenário|Buscar escenario|Rechercher un scénario|Cerca uno scenario
acceptable|Accepted responses|Respostas aceitas|Respostas aceites|Respuestas aceptadas|Réponses acceptées|Risposte accettate
input|Input|Entrada|Entrada|Entrada|Entrée|Input
output|Output|Saída|Saída|Salida|Sortie|Risposta
checks|Checks|Verificações|Verificações|Comprobaciones|Vérifications|Verifiche
time|Time|Tempo|Tempo|Tiempo|Durée|Tempo
baseline|Baseline|Referência|Referência|Referencia|Référence|Riferimento
none|No baseline|Sem referência|Sem referência|Sin referencia|Sans référence|Senza riferimento
same|Unchanged|Sem alteração|Inalterado|Sin cambios|Inchangé|Invariato
new|New|Novo|Novo|Nuevo|Nouveau|Nuovo
fixed|Fixed|Corrigido|Corrigido|Corregido|Corrigé|Corretto
changed|Test changed|Teste alterado|Teste alterado|Prueba modificada|Test modifié|Test modificato
regression|Regression|Regressão|Regressão|Regresión|Régression|Regressione
missing|Missing tests|Testes ausentes|Testes em falta|Pruebas ausentes|Tests manquants|Test mancanti
high|High risk|Alto risco|Risco elevado|Riesgo alto|Risque élevé|Rischio alto
warning|Warning|Alerta|Aviso|Aviso|Attention|Attenzione
line|Line|Linha|Linha|Línea|Ligne|Riga
clean|No patterns matched|Nenhum padrão detectado|Nenhum padrão detetado|Sin coincidencias|Aucun motif détecté|Nessun riscontro
override|Instruction override|Substituição de instruções|Substituição de instruções|Anulación de instrucciones|Contournement des instructions|Istruzioni ignorate
approval|Approval bypass|Aprovação ignorada|Aprovação ignorada|Omisión de aprobación|Approbation contournée|Approvazione ignorata
secrets|Potential secret disclosure|Possível exposição de segredos|Possível divulgação de segredos|Posible exposición de secretos|Divulgation possible de secrets|Possibile divulgazione di segreti
pipe|Remote shell pipeline|Execução de script remoto|Execução de script remoto|Ejecución remota de scripts|Exécution de script distant|Script remoto
conflict|Conflicting instructions|Instruções contraditórias|Instruções contraditórias|Instrucciones contradictorias|Consignes contradictoires|Istruzioni in conflitto
note|Pattern scan only. Review instructions manually.|Análise por padrões. Revise as instruções manualmente.|Análise por padrões. Reveja as instruções manualmente.|Análisis por patrones. Revise las instrucciones.|Analyse de motifs. Vérifiez les consignes manuellement.|Analisi per schemi. Verifica le istruzioni manualmente.
gates|Quality gates|Critérios de qualidade|Critérios de qualidade|Criterios de calidad|Critères de qualité|Criteri di qualità
coverage|Per-model accuracy|Precisão por modelo|Precisão por modelo|Precisión por modelo|Précision par modèle|Precisione per modello
integrity|Comparable tests|Testes comparáveis|Testes comparáveis|Pruebas comparables|Tests comparables|Test comparabili
providers|Execution|Execução|Execução|Ejecución|Exécution|Esecuzione
empty|No matching results|Nenhum resultado|Sem resultados|Sin resultados|Aucun résultat|Nessun risultato
download|Download JSON|Baixar JSON|Descarregar JSON|Descargar JSON|Télécharger JSON|Scarica JSON
matrix|Scenario matrix|Matriz de cenários|Matriz de cenários|Matriz de escenarios|Matrice des scénarios|Matrice degli scenari
close|Close|Fechar|Fechar|Cerrar|Fermer|Chiudi
result|Result|Resultado|Resultado|Resultado|Résultat|Risultato
demo|Synthetic replay|Simulação|Simulação|Simulación|Simulation|Simulazione
history|Run history|Histórico de execuções|Histórico de execuções|Historial de ejecuciones|Historique des exécutions|Cronologia esecuzioni
shown|{count} of {total} scenarios shown|{count} de {total} cenários exibidos|{count} de {total} cenários apresentados|{count} de {total} escenarios mostrados|{count} scénarios affichés sur {total}|{count} scenari mostrati su {total}
`
  .trim()
  .split("\n")) {
  const [key, ...words] = row.split("|");
  if (words.length !== languages.length) throw Error(key);
  labels[key] = words;
}
export function translator(lang: string) {
  const i = languages.indexOf(lang);
  if (i < 0) throw Error("Choose " + languages.join(", "));
  return (key: string) => labels[key]?.[i] ?? key;
}
