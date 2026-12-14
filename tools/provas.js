/* Provas anteriores: links para as provas originais, com crédito à banca. o = arquivo no site oficial (banca/órgão); a = arquivo em site de terceiros */
const PROVAS={
 ufba:[['UFSBA 2025 · Assistente em Administração','IDECAN','https://arquivos.qconcursos.com/prova/arquivo_prova/138016/idecan-2025-ufsba-assistente-em-administracao-prova.pdf','a','Mesmo cargo e a banca do último concurso da UFBA (2022)'],
       ['UFOB 2025 · Assistente em Administração','IDECAN','https://arquivos.qconcursos.com/prova/arquivo_prova/138015/idecan-2025-ufob-assistente-em-administracao-prova.pdf','a','Mesmo cargo, universidade federal da Bahia']],
 ifg:[['IFG 2022 · Assistente em Administração','Centro de Seleção/UFG','https://centrodeselecao.ufg.br/2022/concurso-ifg-tae/sistema/provas_gabaritos/provas/Assistente%20em%20Administracao.pdf','o','Último concurso de técnicos do IFG'],
      ['UFABC 2025 · Assistente em Administração','Instituto AOCP','https://arquivos.qconcursos.com/prova/arquivo_prova/152106/instituto-aocp-2025-ufabc-assistente-em-administracao-prova.pdf','a','Mesmo cargo e mesma banca do IFG 2026']],
 cgu:[['CGU 2022 · Técnico Federal de Finanças e Controle','FGV','https://conhecimento.fgv.br/sites/default/files/concursos/cgu_2021_tecnico_federal_de_financas_e_controletffc_tipo_2.pdf','o','Prova de nível médio do concurso anterior'],
      ['CGU 2022 · todas as provas e gabaritos','FGV','https://conhecimento.fgv.br/concursos/concursocgu21','o','Página oficial do concurso anterior']],
 rfb:[['Receita Federal 2022 · Analista-Tributário','FGV','https://conhecimento.fgv.br/sites/default/files/concursos/cns102-analista-tributario-da-receita-federal-do-brasil-atrfbcns102-tipo-1.pdf','o','Mesma banca do próximo concurso'],
      ['Receita Federal 2022 · todas as provas e gabaritos','FGV','https://conhecimento.fgv.br/concursos/rfb22','o','Página oficial do concurso anterior']],
 bacen:[['Banco Central 2024 · Analista (provas e gabaritos)','Cebraspe','https://www.cebraspe.org.br/concursos/BCB_24','o','Página oficial do último concurso'],
        ['Banco Central 2010 · Técnico (Área 2)','Cesgranrio','https://www.pciconcursos.com.br/provas/download/tecnico-area-2-banco-central-cesgranrio-2010','a','Último concurso para técnico']],
 petro:[['Petrobras 2024 · Nível técnico (conhecimentos básicos)','Cebraspe','https://cdn.cebraspe.org.br/concursos/PETROBRAS_23_NTJ/arquivos/950_PETROBRAS_23_CB1_01.PDF','o','Parte comum a todas as ênfases do último concurso']],
 sefaz:[['Sefaz BA · Agente de Tributos Estaduais (Administração e Finanças)','FGV','https://conhecimento.fgv.br/sites/default/files/concursos/agente_de_tributos_estaduais_administracao_e_financascns001_tipo_3.pdf','o','Último concurso para agente de tributos'],
        ['Sefaz BA · Agente de Tributos Estaduais (Administração Tributária)','FGV','https://conhecimento.fgv.br/sites/default/files/concursos/agente_de_tributos_estaduais_administracao_tributariacns003_tipo_4.pdf','o','Outra área do mesmo concurso']],
 pcmg:[['PC MG · Investigador de Polícia I','FGV','https://conhecimento.fgv.br/sites/default/files/concursos/investigador-de-policia-icns401-tipo-4.pdf','o','Prova mais recente para investigador'],
       ['PC MG 2021 · Investigador, perito e médico legista','FUMARC','https://folha.qconcursos.com/n/concurso-pc-mg-2021-gabaritos-provas-12-dezembro','a','Notícia com os gabaritos e o link dos cadernos']],
 pmba:[['PM BA 2019/2020 · Soldado (prova e gabarito)','IBFC','https://www.direcaoconcursos.com.br/noticias/concurso-pm-ba-ultima-prova-2019','a','Notícia com a prova para baixar']],
 inss:[['INSS 2022 · Técnico do Seguro Social (provas e gabaritos)','Cebraspe','https://www.cebraspe.org.br/concursos/INSS_22','o','Página oficial do último concurso']]
};
const PROVA_NOTA={angra:'É o primeiro concurso da Guarda Civil Municipal de Angra dos Reis, então não há prova anterior.',confef:'Não encontramos a prova do concurso anterior do CONFEF publicada on-line.'};
function provasHTML(id,compact){
  const l=PROVAS[id]||[];
  if(!l.length)return PROVA_NOTA[id]?'<p class="note" style="color:var(--mute);font-size:14px">'+esc(PROVA_NOTA[id])+'</p>':'';
  return '<div class="lnks2">'+l.map(p=>'<a class="lnk" href="'+esc(p[2])+'" target="_blank" rel="noopener"><i>'+ICO.doc+'</i><span><b>'+esc(p[0])+'</b><small>Banca: '+esc(p[1])+(compact?'':' · '+esc(p[4]))+' · '+(p[3]==='o'?'site oficial':'arquivo em '+esc(bancaHost(p[2])))+'</small></span></a>').join('')+'</div>';
}
