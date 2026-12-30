// Tabela fixa de um experimento anterior com Qwen. Nenhum modelo é carregado.
globalThis.Parecer={fator(tipo,estacao,escasso,preparado){
 if(!['furacao','pandemia'].includes(tipo)||!Number.isInteger(estacao)||estacao<0||estacao>3)return 1;
 return [1.0, 0.95, 1.0, 0.975, 1.025, 0.95, 1.025, 0.975, 1.05, 0.95, 1.05, 1.0, 1.025, 0.95, 1.025, 1.0, 1.0, 1.0, 1.05, 1.025, 1.0, 0.95, 1.05, 0.95, 1.05, 1.0, 1.05, 1.0, 1.05, 1.0, 1.05, 1.05][(tipo==='furacao'?16:0)+4*estacao+2*Number(!!escasso)+Number(!!preparado)]??1
}};
