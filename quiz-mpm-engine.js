/* =========================================================================
   MOTOR COMPARTILHADO — perguntas, pontuação e helpers do MPM
   Usado por quiz-mpm-lamirrer.html (sessão ao vivo) e mpm-aluna.html (acesso
   automático da aluna). Qualquer mudança aqui afeta os dois.
   ========================================================================= */

/* =========================================================================
   TEXTOS DE TRANSIÇÃO ENTRE ETAPAS
   ========================================================================= */
const TEXT_INTRO = {
  kicker: "Patrícia Lamirrer · Lamirrer Brand Boutique",
  title: "Mapa de Posicionamento Magnético",
  subtitle: "vamos descobrir sua essência?",
  body: `
    <blockquote>Esse teste foi criado para te ajudar a reconhecer quais energias e características vibram mais forte em você — como mulher, empreendedora e marca.</blockquote>
    <p>Você vai passar por duas etapas:<br>
    → Uma relacionada à sua essência interior, o que te move<br>
    → Outra sobre a sua imagem estratégica, como o mundo percebe você</p>
    <p>Ao final, você terá uma leitura clara de onde está sua potência. E esse será o primeiro passo pra comunicar com mais verdade, vender com mais magnetismo e construir uma marca com identidade.</p>
    <p><em>Respira fundo. Responde com intuição. Vamos juntas.</em></p>
  `
};

const TEXT_SOUL_INTRO = {
  kicker: "Etapa 1 de 2",
  title: "Arquétipos de Alma",
  body: `
    <p><strong>O que move a sua alma empreendedora?</strong></p>
    <p>Essa parte do teste revela sua essência interna, a raiz energética da sua marca. Aqui, usamos os arquétipos do Sagrado Feminino, que representam ciclos, energias e formas de estar no mundo — muito além da lógica de produtividade.</p>
    <p>Cada arquétipo é um tipo de força vital que você carrega:<br>
    → Algumas de nós acolhem, outras guerreiam<br>
    → Algumas encantam, outras transmutam</p>
    <p>Saber qual dessas energias é predominante em você te ajuda a fazer escolhas mais alinhadas, comunicar com autenticidade e parar de se comparar com modelos que não têm nada a ver com a sua natureza.</p>
    <p><em>Você não vai descobrir quem "deveria ser". Vai descobrir quem você já é.</em></p>
  `
};

const TEXT_EXTERNAL_INTRO = {
  kicker: "Etapa 2 de 2",
  title: "Arquétipos de Essência Externa",
  body: `
    <p><strong>Como sua marca é percebida?</strong></p>
    <p>Essa etapa revela o seu arquétipo de imagem estratégica: a forma como você se posiciona no mundo, como se expressa e como sua marca é lida pelas pessoas.</p>
    <p>Usamos aqui os arquétipos de Jung, base do branding emocional moderno. Eles ajudam a entender:<br>
    → Qual é o seu estilo de comunicação mais natural<br>
    → O que seu público sente quando entra em contato com você<br>
    → Como construir uma presença coerente com quem você é por dentro</p>
    <p>Essa é a sua presença estratégica — e não tem a ver com fingir, mas com escolher com consciência o que você quer representar. Quando sua essência e sua imagem estão alinhadas, o mercado para de te confundir. E você para de se questionar.</p>
  `
};

/* =========================================================================
   PERGUNTAS ABERTAS SOBRE O NEGÓCIO — respondidas por escrito antes do quiz
   ========================================================================= */
const NEGOCIO_QUESTIONS = [
  { key:"negocio", label:"Fale sobre seu negócio" },
  { key:"publico", label:"Pra quem é o seu negócio?" },
  { key:"percepcao", label:"O que você quer que percebam com o seu negócio? (o que seu público deve te enxergar)" },
  { key:"sentimento", label:"O que você quer entregar com o seu negócio? (como seu público deve se sentir)" },
  { key:"entrega", label:"O que você já entrega com seu negócio? Fale sobre seus serviços." },
  { key:"motivo_mapa", label:"Por que você decidiu fazer o mapa?" },
  { key:"dificuldade", label:"O que você sente que está faltando no seu posicionamento hoje? E qual sua maior dificuldade?" },
  { key:"sentir_marca", label:"Como você gostaria de se sentir com sua marca?" }
];

/* =========================================================================
   DADOS DO QUESTIONÁRIO (perguntas de múltipla escolha)
   ========================================================================= */

const SOUL_INFO = {
  "Donzela": "A Donzela pulsa em você através do entusiasmo, da leveza e da capacidade de enxergar possibilidades onde outras veem obstáculos. Ela sonha alto, começa com brilho nos olhos e contagia quem está por perto com sua energia inicial.",
  "Amante": "A Amante vive em você pela sensualidade, pelo desejo genuíno e pela capacidade de se conectar profundamente com o que ama. Ela sente antes de pensar, e transforma tudo que toca em experiência.",
  "Mãe": "A Mãe se expressa em você através do cuidado, da entrega e da capacidade de sustentar o que importa. Ela acolhe, nutre e constrói com presença constante — mesmo quando ninguém está vendo.",
  "Rainha": "A Rainha reina em você pela liderança natural, pela organização e pelo senso de comando. Ela decide com clareza, constrói estrutura e não abre mão do próprio valor.",
  "Feiticeira": "A Feiticeira habita em você pela intuição afiada e pela capacidade de transformar tudo que toca. Ela enxerga camadas que outras não veem e trabalha nos bastidores da transmutação.",
  "Anciã": "A Anciã se manifesta em você pela sabedoria silenciosa e pela visão de longo prazo. Ela observa antes de agir, guarda memória e entrega verdade sem pressa.",
  "Sacerdotisa": "A Sacerdotisa vive em você pela conexão com o sagrado e pela intuição espiritual. Ela escuta o invisível, confia no tempo certo e manifesta com propósito.",
  "Guerreira": "A Guerreira pulsa em você pela coragem de agir e pelo foco inabalável. Ela não espera condições perfeitas — ela avança, mesmo com medo.",
  "Curadora": "A Curadora se expressa em você pela capacidade de equilibrar, tratar e restaurar. Ela cuida com presença e verdade, buscando sempre o bem-estar de quem está ao redor — inclusive o dela mesma.",
  "Selvagem": "A Selvagem habita em você pela liberdade e pela recusa a se encaixar em moldes que não são seus. Ela precisa de espaço para ser autêntica, e floresce fora das regras impostas."
};

const EXTERNAL_INFO = {
  "Governante": "A Governante comunica autoridade, excelência e controle. No mercado, ela é lida como referência — quem organiza, lidera e estabelece padrão.",
  "Criadora": "A Criadora comunica originalidade e visão própria. No mercado, ela é lida como quem reinventa, expressa autenticidade e nunca copia fórmulas prontas.",
  "Cuidadora": "A Cuidadora comunica acolhimento e confiança. No mercado, ela é lida como quem se importa de verdade e constrói relação antes de vender.",
  "Rebelde": "A Rebelde comunica ruptura e coragem. No mercado, ela é lida como quem questiona o óbvio e abre caminho onde havia só repetição.",
  "Boba da Corte": "A Boba da Corte comunica leveza e conexão descomplicada. No mercado, ela é lida como quem aproxima, diverte e desarma qualquer rigidez.",
  "Maga": "A Maga comunica transformação e profundidade. No mercado, ela é lida como quem entrega mudança real, não só conteúdo — quem move o que toca.",
  "Inocente": "A Inocente comunica esperança e simplicidade genuína. No mercado, ela é lida como fonte de leveza, positividade e confiança no que é bom.",
  "Heroína": "A Heroína comunica força e superação. No mercado, ela é lida como quem entrega resultado, vence desafios e inspira pela conquista.",
  "Sábia": "A Sábia comunica conhecimento e clareza. No mercado, ela é lida como autoridade intelectual — quem educa, explica e traz consciência.",
  "Exploradora": "A Exploradora comunica movimento e liberdade. No mercado, ela é lida como quem está sempre um passo à frente, abrindo novos caminhos e formatos.",
  "Mulher Comum": "A Mulher Comum comunica proximidade e verdade sem filtros. No mercado, ela é lida como acessível, real e genuinamente parecida com quem a segue.",
  "Amante Externa": "A Amante comunica encantamento e conexão emocional. No mercado, ela é lida como quem cria experiências memoráveis e vínculos que vão além da transação."
};
// obs: usamos a chave "Amante Externa" só internamente para não colidir com a Amante de alma;
// no texto exibido ela aparece sempre como "Amante".
function displayName(archetype){
  return archetype === "Amante Externa" ? "Amante" : archetype;
}

const SOUL_QUESTIONS = [
  { q:"Quando você começa um novo projeto, você…", options:[
    {t:"Sonha com tudo o que pode ser, cheia de entusiasmo", a:"Donzela"},
    {t:"Visualiza o impacto e o desejo por trás", a:"Amante"},
    {t:"Pensa nas pessoas que vai ajudar", a:"Mãe"},
    {t:"Já organiza tudo como uma rainha que lidera", a:"Rainha"},
    {t:"Sente as transformações que aquilo vai causar", a:"Feiticeira"},
    {t:"Reflete sobre o que vai deixar de legado", a:"Anciã"},
    {t:"Intui se aquilo realmente é pra você", a:"Sacerdotisa"},
    {t:"Vai direto à ação, com foco", a:"Guerreira"},
    {t:"Pensa como aquilo pode curar ou equilibrar você e os outros", a:"Curadora"},
    {t:"Só começa se sentir liberdade pra ser você", a:"Selvagem"}
  ]},
  { q:"No seu tempo livre, o que mais te nutre?", options:[
    {t:"Criar algo novo, mesmo que simples", a:"Donzela"},
    {t:"Dançar, cuidar do corpo, seduzir a si mesma", a:"Amante"},
    {t:"Estar com pessoas queridas, cuidar de quem ama", a:"Mãe"},
    {t:"Planejar seus próximos passos, sentindo poder", a:"Rainha"},
    {t:"Escrever, mergulhar no seu mundo", a:"Feiticeira"},
    {t:"Ficar em silêncio, tomar chá, observar", a:"Anciã"},
    {t:"Meditar, orar ou criar rituais", a:"Sacerdotisa"},
    {t:"Fazer algo que exige foco e atitude", a:"Guerreira"},
    {t:"Cuidar de plantas, de si mesma ou dos outros", a:"Curadora"},
    {t:"Estar na natureza, sozinha ou com bicho", a:"Selvagem"}
  ]},
  { q:"Sua maior força está em…", options:[
    {t:"Sua capacidade de sonhar", a:"Donzela"},
    {t:"Sua sensualidade e magnetismo", a:"Amante"},
    {t:"Sua entrega e acolhimento", a:"Mãe"},
    {t:"Sua liderança natural", a:"Rainha"},
    {t:"Sua intuição e profundidade", a:"Feiticeira"},
    {t:"Sua sabedoria e visão", a:"Anciã"},
    {t:"Sua conexão com o sagrado", a:"Sacerdotisa"},
    {t:"Sua coragem pra agir", a:"Guerreira"},
    {t:"Sua energia de cura e cuidado", a:"Curadora"},
    {t:"Sua liberdade e autenticidade", a:"Selvagem"}
  ]},
  { q:"Se você fosse reconhecida por uma qualidade, seria…", options:[
    {t:"Criatividade", a:"Donzela"},
    {t:"Magnetismo", a:"Amante"},
    {t:"Cuidado", a:"Mãe"},
    {t:"Força e elegância", a:"Rainha"},
    {t:"Mistério e profundidade", a:"Feiticeira"},
    {t:"Sabedoria", a:"Anciã"},
    {t:"Espiritualidade", a:"Sacerdotisa"},
    {t:"Foco e atitude", a:"Guerreira"},
    {t:"Poder de curar e escutar", a:"Curadora"},
    {t:"Liberdade e coragem de ser", a:"Selvagem"}
  ]},
  { q:"Quando você está em crise, o que te ajuda a voltar pro eixo?", options:[
    {t:"Lembrar do que posso criar", a:"Donzela"},
    {t:"Me reconectar com meu corpo", a:"Amante"},
    {t:"Cuidar de quem eu amo", a:"Mãe"},
    {t:"Retomar o controle e planejar", a:"Rainha"},
    {t:"Escrever, sentir e transformar", a:"Feiticeira"},
    {t:"Ouvir o silêncio e aceitar", a:"Anciã"},
    {t:"Me conectar com algo maior", a:"Sacerdotisa"},
    {t:"Agir, mesmo com medo", a:"Guerreira"},
    {t:"Buscar ajuda ou me tratar com cuidado", a:"Curadora"},
    {t:"Me isolar no meu espaço, com liberdade", a:"Selvagem"}
  ]},
  { q:"O que mais te incomoda quando está em ambientes de trabalho ou criação?", options:[
    {t:"Falta de liberdade pra imaginar", a:"Donzela"},
    {t:"Falta de conexão verdadeira", a:"Amante"},
    {t:"Falta de cuidado entre as pessoas", a:"Mãe"},
    {t:"Falta de organização e visão", a:"Rainha"},
    {t:"Superficialidade", a:"Feiticeira"},
    {t:"Pressa pra tudo sem escuta", a:"Anciã"},
    {t:"Falta de sentido no que se faz", a:"Sacerdotisa"},
    {t:"Falta de atitude e responsabilidade", a:"Guerreira"},
    {t:"Falta de propósito e afeto", a:"Curadora"},
    {t:"Falta de autenticidade", a:"Selvagem"}
  ]},
  { q:"Como você lida com as suas emoções?", options:[
    {t:"Tento entender o que estou sentindo", a:"Donzela"},
    {t:"Me permito sentir intensamente", a:"Amante"},
    {t:"Cuido de mim e dos outros ao mesmo tempo", a:"Mãe"},
    {t:"Organizo mentalmente pra não perder o controle", a:"Rainha"},
    {t:"Escrevo, mergulho, transformo", a:"Feiticeira"},
    {t:"Observo com distância e acolho em silêncio", a:"Anciã"},
    {t:"Transcendo e entrego ao divino", a:"Sacerdotisa"},
    {t:"Canalizo em movimento e ação", a:"Guerreira"},
    {t:"Trato com cuidado e intenção", a:"Curadora"},
    {t:"Vivo o que sinto com liberdade, sem filtro", a:"Selvagem"}
  ]},
  { q:"Em um grupo de mulheres, você costuma ser vista como…", options:[
    {t:"A entusiasmada que anima todo mundo", a:"Donzela"},
    {t:"A sensual, espontânea e charmosa", a:"Amante"},
    {t:"A que acolhe e segura as outras", a:"Mãe"},
    {t:"A que toma decisões e comanda", a:"Rainha"},
    {t:"A mística, profunda e diferente", a:"Feiticeira"},
    {t:"A mais silenciosa e sábia", a:"Anciã"},
    {t:"A espiritualizada e centrada", a:"Sacerdotisa"},
    {t:"A prática, objetiva e direta", a:"Guerreira"},
    {t:"A que sempre sabe como ajudar", a:"Curadora"},
    {t:"A autêntica que não se encaixa em nada", a:"Selvagem"}
  ]},
  { q:"Quando você pensa em sua marca pessoal, o que gostaria que as pessoas sentissem?", options:[
    {t:"Inspiração, leveza e curiosidade", a:"Donzela"},
    {t:"Desejo, encanto e magnetismo", a:"Amante"},
    {t:"Acolhimento, segurança e afeto", a:"Mãe"},
    {t:"Respeito, confiança e admiração", a:"Rainha"},
    {t:"Mistério, profundidade e impacto", a:"Feiticeira"},
    {t:"Sabedoria, calma e ancestralidade", a:"Anciã"},
    {t:"Espiritualidade, conexão e sentido", a:"Sacerdotisa"},
    {t:"Força, foco e direção", a:"Guerreira"},
    {t:"Equilíbrio, cuidado e bem-estar", a:"Curadora"},
    {t:"Liberdade, verdade e ousadia", a:"Selvagem"}
  ]},
  { q:"Se você pudesse resumir sua potência com uma frase, seria…", options:[
    {t:"“Eu vejo beleza em tudo que começa.”", a:"Donzela"},
    {t:"“Eu transformo tudo que toco.”", a:"Amante"},
    {t:"“Eu acolho e sustento o que importa.”", a:"Mãe"},
    {t:"“Eu lidero com visão e amor-próprio.”", a:"Rainha"},
    {t:"“Eu transcendo e transformo através do invisível.”", a:"Feiticeira"},
    {t:"“Eu sou a memória viva de tudo que veio antes.”", a:"Anciã"},
    {t:"“Eu escuto o divino e manifesto.”", a:"Sacerdotisa"},
    {t:"“Eu ajo com coragem e propósito.”", a:"Guerreira"},
    {t:"“Eu curo com presença e verdade.”", a:"Curadora"},
    {t:"“Eu sou livre — e isso basta.”", a:"Selvagem"}
  ]}
];

const EXTERNAL_QUESTIONS = [
  { q:"Quando algo novo te desafia, o que vem primeiro?", options:[
    {t:"Me organizo pra dominar o processo com excelência", a:"Governante"},
    {t:"Quero inovar e fazer do meu jeito", a:"Criadora"},
    {t:"Penso em como posso ajudar outras pessoas com isso", a:"Cuidadora"},
    {t:"Questiono por que isso existe e se realmente faz sentido", a:"Rebelde"},
    {t:"Tento rir da situação ou levo com leveza", a:"Boba da Corte"},
    {t:"Me conecto com o porquê mais profundo disso", a:"Maga"},
    {t:"Confio que vai dar certo, sigo com fé", a:"Inocente"},
    {t:"Encaro como missão e desafio pessoal", a:"Heroína"},
    {t:"Pesquiso tudo, preciso entender antes de agir", a:"Sábia"},
    {t:"Sinto que preciso experimentar pra aprender", a:"Exploradora"},
    {t:"Tento lidar da forma mais simples e prática possível", a:"Mulher Comum"},
    {t:"Quero que seja prazeroso e significativo pra mim", a:"Amante Externa"}
  ]},
  { q:"Como você reage a elogios?", options:[
    {t:"Gosto, mas prefiro manter postura", a:"Governante"},
    {t:"Me sinto reconhecida como criativa", a:"Criadora"},
    {t:"Fico feliz se ajudei alguém", a:"Cuidadora"},
    {t:"Penso: “É, tô mesmo quebrando padrões”", a:"Rebelde"},
    {t:"Respondo com bom humor", a:"Boba da Corte"},
    {t:"Agradeço e reflito sobre o que aquilo ativa em mim", a:"Maga"},
    {t:"Recebo com gratidão, como uma criança feliz", a:"Inocente"},
    {t:"Me motiva a seguir entregando mais", a:"Heroína"},
    {t:"Analiso se foi justo ou verdadeiro", a:"Sábia"},
    {t:"Fico curiosa sobre o impacto que causei", a:"Exploradora"},
    {t:"Dou risada, fico sem graça", a:"Mulher Comum"},
    {t:"Gosto quando elogiam meu jeito, minha energia", a:"Amante Externa"}
  ]},
  { q:"Qual dessas frases representa melhor sua relação com a vida?", options:[
    {t:"“Responsabilidade é liberdade.”", a:"Governante"},
    {t:"“Tudo pode ser recriado.”", a:"Criadora"},
    {t:"“Cuidar é o maior ato de poder.”", a:"Cuidadora"},
    {t:"“Não nasci pra seguir regras.”", a:"Rebelde"},
    {t:"“Levar a vida leve é minha estratégia.”", a:"Boba da Corte"},
    {t:"“Transformar é meu dom.”", a:"Maga"},
    {t:"“A vida é boa. Sempre foi.”", a:"Inocente"},
    {t:"“Superar é o que me move.”", a:"Heroína"},
    {t:"“Tudo tem uma explicação.”", a:"Sábia"},
    {t:"“A vida é um caminho pra explorar.”", a:"Exploradora"},
    {t:"“Ser comum é ser real.”", a:"Mulher Comum"},
    {t:"“Tudo é mais bonito com sentimento.”", a:"Amante Externa"}
  ]},
  { q:"Quando você pensa na sua marca, o que mais te importa?", options:[
    {t:"Ser reconhecida como autoridade", a:"Governante"},
    {t:"Ser vista como autêntica e criativa", a:"Criadora"},
    {t:"Passar acolhimento e confiança", a:"Cuidadora"},
    {t:"Romper padrões no meu nicho", a:"Rebelde"},
    {t:"Criar conexão leve e divertida", a:"Boba da Corte"},
    {t:"Transformar vidas de forma profunda", a:"Maga"},
    {t:"Inspirar otimismo e esperança", a:"Inocente"},
    {t:"Mostrar resultados e conquista", a:"Heroína"},
    {t:"Educar e trazer consciência", a:"Sábia"},
    {t:"Levar minha mensagem a outros lugares", a:"Exploradora"},
    {t:"Ser acessível e próxima do meu público", a:"Mulher Comum"},
    {t:"Criar conexão emocional com meus clientes", a:"Amante Externa"}
  ]},
  { q:"Qual dessas atitudes descreve melhor seu estilo no dia a dia?", options:[
    {t:"Gosto de liderar e planejar", a:"Governante"},
    {t:"Faço tudo com um toque meu", a:"Criadora"},
    {t:"Sempre tenho tempo pra ouvir alguém", a:"Cuidadora"},
    {t:"Desconstruo o que não faz sentido", a:"Rebelde"},
    {t:"Trago leveza pra qualquer ambiente", a:"Boba da Corte"},
    {t:"Sou intuitiva, sinto o que precisa ser feito", a:"Maga"},
    {t:"Tento manter a fé e o otimismo", a:"Inocente"},
    {t:"Faço acontecer, gosto de desafio", a:"Heroína"},
    {t:"Gosto de aprender e ensinar", a:"Sábia"},
    {t:"Preciso de liberdade pra funcionar bem", a:"Exploradora"},
    {t:"Gosto de fazer parte, não de me destacar", a:"Mulher Comum"},
    {t:"Prezo por relações com profundidade e presença", a:"Amante Externa"}
  ]},
  { q:"Quando alguém te pede ajuda, sua primeira reação é:", options:[
    {t:"Ver como posso assumir o controle da situação", a:"Governante"},
    {t:"Pensar numa solução criativa", a:"Criadora"},
    {t:"Oferecer apoio emocional e escuta", a:"Cuidadora"},
    {t:"Incentivar a questionar o problema", a:"Rebelde"},
    {t:"Tentar aliviar a tensão com humor", a:"Boba da Corte"},
    {t:"Perceber o que está por trás do pedido", a:"Maga"},
    {t:"Acolher sem pensar muito", a:"Inocente"},
    {t:"Agir de forma prática e objetiva", a:"Heroína"},
    {t:"Analisar a situação com lógica", a:"Sábia"},
    {t:"Ver se aquilo abre uma nova experiência", a:"Exploradora"},
    {t:"Ajudar como puder, sem complicar", a:"Mulher Comum"},
    {t:"Cuidar da pessoa e fortalecer o vínculo", a:"Amante Externa"}
  ]},
  { q:"Sobre sua comunicação, qual é sua maior intenção?", options:[
    {t:"Gerar respeito e admiração", a:"Governante"},
    {t:"Mostrar originalidade e visão", a:"Criadora"},
    {t:"Acolher e gerar empatia", a:"Cuidadora"},
    {t:"Provocar reflexão e quebra de padrões", a:"Rebelde"},
    {t:"Criar proximidade com leveza", a:"Boba da Corte"},
    {t:"Mover e transformar quem me escuta", a:"Maga"},
    {t:"Inspirar esperança e positividade", a:"Inocente"},
    {t:"Passar força e entrega", a:"Heroína"},
    {t:"Educar com profundidade", a:"Sábia"},
    {t:"Estimular curiosidade e movimento", a:"Exploradora"},
    {t:"Mostrar que sou real e acessível", a:"Mulher Comum"},
    {t:"Encantar e envolver emocionalmente", a:"Amante Externa"}
  ]},
  { q:"O que mais te motiva a seguir empreendendo?", options:[
    {t:"Construir um legado de liderança", a:"Governante"},
    {t:"Criar algo único que expresse quem sou", a:"Criadora"},
    {t:"Impactar positivamente a vida das pessoas", a:"Cuidadora"},
    {t:"Transformar o mercado e quebrar ciclos", a:"Rebelde"},
    {t:"Viver do meu jeito, sem pressão", a:"Boba da Corte"},
    {t:"Expandir consciência através do que faço", a:"Maga"},
    {t:"Levar esperança pra outras mulheres", a:"Inocente"},
    {t:"Bater metas e realizar grandes coisas", a:"Heroína"},
    {t:"Compartilhar sabedoria", a:"Sábia"},
    {t:"Explorar novos formatos, experiências e caminhos", a:"Exploradora"},
    {t:"Ter liberdade financeira sem me afastar das raízes", a:"Mulher Comum"},
    {t:"Criar relações e experiências que tocam", a:"Amante Externa"}
  ]},
  { q:"Em uma frase, o que é o mais importante pra você como empreendedora?", options:[
    {t:"Ser referência no que faço", a:"Governante"},
    {t:"Ser reconhecida pela minha autenticidade", a:"Criadora"},
    {t:"Fazer diferença real na vida das pessoas", a:"Cuidadora"},
    {t:"Romper padrões e abrir caminho pra outras", a:"Rebelde"},
    {t:"Me divertir no processo", a:"Boba da Corte"},
    {t:"Criar transformações profundas", a:"Maga"},
    {t:"Ser luz em tempos difíceis", a:"Inocente"},
    {t:"Entregar resultados consistentes", a:"Heroína"},
    {t:"Ensinar o que aprendi", a:"Sábia"},
    {t:"Sentir que estou em constante movimento", a:"Exploradora"},
    {t:"Ser lembrada pela minha verdade simples", a:"Mulher Comum"},
    {t:"Encantar e gerar experiências memoráveis", a:"Amante Externa"}
  ]},
  { q:"O que você mais deseja desenvolver em você nesse momento?", options:[
    {t:"Organização e liderança", a:"Governante"},
    {t:"Expressividade e autenticidade", a:"Criadora"},
    {t:"Empatia e paciência", a:"Cuidadora"},
    {t:"Coragem pra romper padrões", a:"Rebelde"},
    {t:"Leveza e prazer", a:"Boba da Corte"},
    {t:"Intuição e profundidade", a:"Maga"},
    {t:"Confiança e positividade", a:"Inocente"},
    {t:"Foco e disciplina", a:"Heroína"},
    {t:"Clareza e sabedoria", a:"Sábia"},
    {t:"Liberdade e novas vivências", a:"Exploradora"},
    {t:"Simplicidade e constância", a:"Mulher Comum"},
    {t:"Presença e conexão emocional", a:"Amante Externa"}
  ]}
];

/* =========================================================================
   HELPERS DE PONTUAÇÃO
   ========================================================================= */
function scoreOf(answers, questions){
  const scores = {};
  answers.forEach((choice, i) => {
    if(choice === null) return;
    const a = questions[i].options[choice].a;
    scores[a] = (scores[a]||0) + 1;
  });
  return scores;
}
function ranked(scores){
  return Object.entries(scores).sort((a,b)=>b[1]-a[1]);
}
function dominant(scores){
  const r = ranked(scores);
  return r.length ? r[0][0] : null;
}
// Complementares: 2º e 3º lugar da camada (nunca preenche com pontuação zero).
// Entre as duas camadas (alma + externa), o total esperado fica entre 3 e 4 (26/11, confirmado com a Patrícia).
function getComplementares(scores, dom){
  // sempre retorna 2º/3º lugar, mesmo com pontuação 0 — a leitura nunca
  // pode ficar só com o núcleo, sempre precisa de complementares (regra do método)
  const rank = ranked(scores).filter(([a]) => a !== dom);
  return rank.slice(0, 2);
}
function escapeHtml(s){
  return String(s||"").replace(/[&<>"']/g, m => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
}
