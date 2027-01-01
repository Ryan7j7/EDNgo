'use strict';
/* Les explications données quand une réponse ne colle pas, et ce que montre chaque examen.
   CAUSE : pourquoi cette cause ne va pas chez ce patient, avec ses signes à lui.
   AVANT : pourquoi il faut une hypothèse avant de demander cet examen. MONTRE : ce qu'il montre.
   ZONES : où est la gêne, sur la silhouette de la salle d'attente. */
window.POURQUOI = (() => {
  const CAUSE = {
    diabete: {
      alcool: 'Il boit un verre le dimanche, c’est tout. En revanche, son diabète a douze ans et il le surveille mal.',
      amyl: 'L’amylose irait avec des canaux carpiens et un parent malade. Il n’a rien de tout cela, et son diabète suffit à tout expliquer.',
      mag: 'Une IgM anti-MAG donnerait un pic à l’immunofixation et un ENMG démyélinisant. Ici, l’ENMG est axonal.',
      cmt: 'Une maladie de Charcot commence dans l’enfance, avec des pieds creux et d’autres cas dans la famille. Lui a commencé à plus de 60 ans, après douze ans de diabète.'
    },
    sgb: {
      pidc: 'C’est le même tableau, mais la PIDC s’aggrave pendant plus de deux mois. Chez elle, tout s’est installé en quatre jours.',
      porph: 'Une porphyrie donne mal au ventre, des troubles psychiques et des urines foncées. Elle a surtout eu une gastro-entérite deux semaines plus tôt.',
      lyme: 'Une neuroborréliose fait mal la nuit et remplit le liquide de lymphocytes. Ici, pas de tique, mais une diarrhée deux semaines avant.'
    },
    compression: {
      menin: 'Un méningiome pousse lentement, sur des mois. Elle marchait seule la semaine dernière, et elle a eu un cancer du sein.',
      spondy: 'Une infection du disque donnerait de la fièvre. Elle est à 37 °C, elle a maigri, et elle a eu un cancer du sein.',
      infm: 'Un infarctus de la moelle s’installe en quelques minutes. Chez elle, ça dure depuis trois jours, après un mois de mal de dos la nuit.',
      hernie: 'Une hernie au milieu du dos est très rare. Une douleur qui réveille, cinq kilos en moins et un ancien cancer font chercher une métastase.'
    },
    queue: {
      canal: 'Un canal étroit fait mal à la marche depuis des mois, et se calme penché en avant. Chez elle, tout a lâché d’un coup en soulevant un carton.',
      epen: 'Un épendymome grossit lentement. Un début brutal à l’effort, chez quelqu’un qui a des lumbagos depuis dix ans, fait penser au disque.',
      meta: 'Elle n’a ni cancer ni amaigrissement, et la douleur a commencé à l’instant où elle a porté vingt kilos.'
    },
    carpien: {
      c6: 'Une racine C6 ferait mal depuis le cou et toucherait l’avant-bras et le réflexe stylo-radial. Chez elle, rien au-dessus du poignet, et le cou est souple.',
      hypot: 'Une hypothyroïdie ferait prendre du poids et toucherait souvent les deux mains. Son poids ne bouge pas, et une seule main est prise.',
      amyl: 'L’amylose donne un canal carpien des deux côtés, avec d’autres nerfs et le cœur. Elle n’a qu’une main touchée, et vingt ans de caisse.',
      diabete: 'Un diabète peut favoriser un canal carpien, mais elle n’en a pas. Ses vingt ans de gestes répétés suffisent.'
    },
    ulnaire: {
      fract: 'Il n’a reçu aucun choc. Ce qu’il raconte, c’est dix heures par jour le coude appuyé sur la portière.',
      pancoa: 'Un cancer du sommet du poumon ferait très mal au bras, toucherait aussi le pouce et rétrécirait souvent la pupille. Son pouce est bon et ses yeux sont normaux.',
      hnpp: 'Cette maladie donne des paralysies à répétition, à plusieurs endroits, et d’autres cas dans la famille. Il n’a qu’un nerf touché, là où il s’appuie.',
      diabete: 'Le diabète touche d’abord les pieds, des deux côtés. Ici, c’est un seul nerf, juste à l’endroit de l’appui.'
    },
    s1: {
      canal: 'Un canal étroit gêne plutôt après 50 ans, à la marche, et se calme penché en avant. Il a 38 ans, et c’est parti en portant des sacs de terre.',
      meta: 'À 38 ans, sans cancer, sans amaigrissement et avec un début à l’effort, rien n’évoque une métastase.',
      lyme: 'Une neuroborréliose fait mal surtout la nuit, sans effort, après une tique. Lui a mal quand il tousse et quand on lève sa jambe : c’est mécanique.'
    },
    l5par: {
      post: 'Une compression du nerf au genou laisserait la fesse intacte et ne commencerait pas par une sciatique. Son moyen fessier est faible, après dix jours de douleur.',
      canal: 'Un canal étroit évolue sur des mois, à la marche. Ici, dix jours de sciatique puis un pied qui tombe : c’est le disque.',
      vascu: 'Une vascularite donnerait un nerf très douloureux, avec de la fièvre ou un amaigrissement. Ici, la douleur descendait du dos et suivait la racine L5.'
    },
    c7: {
      arthro: 'L’arthrose serre la racine lentement. Ici, un torticolis, puis une douleur qui descend d’un coup dans le bras : c’est un disque qui est sorti.',
      pancoa: 'Un cancer du sommet du poumon toucherait le petit doigt et l’œil. Lui, c’est le majeur et le triceps, et son poids ne bouge pas.',
      lyme: 'Ni tique ni plaque rouge, et la douleur vient quand il tourne la tête ou qu’il tousse : elle est mécanique.'
    },
    myasthenie: {
      lems: 'Un Lambert-Eaton affaiblit surtout les jambes, abolit les réflexes et donne la bouche sèche. Chez elle, ce sont les yeux, et les réflexes sont normaux.',
      botul: 'Le botulisme s’installe en un ou deux jours, avec de grandes pupilles et la bouche sèche. Chez elle, ça varie depuis deux mois, et les pupilles sont normales.',
      bask: 'Un anévrisme qui appuie sur le nerf donne une paupière qui tombe en permanence, une grosse pupille et mal à la tête. La sienne change d’heure en heure.'
    },
    avcg: {
      athero: 'C’est possible, mais son cœur est irrégulier et il n’a pas d’anticoagulant. Avec un déficit maximal d’emblée, le caillot vient du cœur.',
      hemo: 'Seule l’imagerie peut le dire. Sans saignement à l’image, c’est une artère bouchée.',
      lacun: 'Un petit infarctus profond ne coupe pas la parole. Il ne trouve plus ses mots : c’est le cortex, donc une grosse artère.',
      dissec: 'Une dissection touche plutôt un sujet jeune, avec une douleur du cou. Il a 68 ans, pas de douleur, et un cœur irrégulier.'
    },
    vascularite: {
      diabete: 'C’est l’autre grande cause, mais elle n’est pas diabétique. Et la fièvre, les six kilos perdus et les taches aux chevilles viennent d’ailleurs.',
      nmmbc: 'Cette maladie est seulement motrice, sans douleur, et avance sur des années. Chez elle, ça a été brutal, très douloureux, avec des zones endormies.',
      lepre: 'Il faudrait avoir vécu en zone d’endémie et des taches insensibles. Elle a de la fièvre, de l’asthme et un purpura.',
      hnpp: 'Cette maladie paralyse après un appui, sans douleur. Elle ne s’est appuyée sur rien, et elle souffre jour et nuit.'
    },
    radial: {
      fract: 'Il n’est pas tombé et n’a pas mal au bras. Il s’est endormi le bras sur un dossier de chaise.',
      compr: 'Un nerf coincé dans un défilé souffre lentement, avec des douleurs. Lui s’est réveillé la main tombante, sans avoir mal.',
      hnpp: 'On y penserait si ça se répétait ou s’il y avait d’autres cas dans la famille. C’est la première fois, et la posture suffit.',
      vascu: 'Une vascularite ferait très mal, avec de la fièvre ou un amaigrissement. Lui n’a aucune douleur.'
    },
    sla: {
      arthro: 'Une moelle serrée au cou donnerait des troubles sensitifs et n’atteindrait jamais la langue. Lui sent tout, et sa langue a fondu.',
      nmmbc: 'Cette maladie ne donne ni réflexe vif, ni Babinski, et elle épargne la langue. Lui a des signes centraux et la langue touchée.',
      mya: 'Une myasthénie varie dans la journée et ne fait pas fondre les muscles. Ici, tout s’aggrave depuis huit mois, avec des muscles qui sautent.',
      diabete: 'Un diabète toucherait la sensibilité, d’abord aux pieds. Lui sent tout normalement, et ses réflexes sont vifs.'
    },
    fibulaire: {
      hernie: 'Une hernie L5 ferait mal depuis le dos et affaiblirait aussi la fesse. Elle n’a aucune douleur, et son moyen fessier est normal.',
      vascu: 'Une vascularite ferait très mal. Elle n’a aucune douleur, et elle vient de passer deux jours accroupie.',
      hnpp: 'On y penserait si ça se répétait ou s’il y avait d’autres cas dans la famille. C’est la première fois, après un appui évident.',
      compr: 'Une compression chronique viendrait petit à petit. Ici, c’est arrivé d’un coup, en se relevant après deux jours accroupie.'
    },
    alcool: {
      diabete: 'Il n’est pas diabétique. En revanche, il boit deux bouteilles de vin par jour et ne mange presque plus.',
      carb12: 'Une carence en B12 toucherait surtout la vibration et l’équilibre, avec un Babinski. Lui a des brûlures, des crampes, et pas de Babinski.',
      medic: 'Il ne prend aucun médicament. Ce qui abîme ses nerfs, ce sont deux bouteilles de vin par jour.',
      amyl: 'L’amylose donne des malaises debout, un cœur malade et d’autres cas dans la famille. Lui a surtout beaucoup d’alcool et une dénutrition.'
    },
    sep: {
      meta: 'À 29 ans, sans cancer et sans mal de dos, c’est très improbable. Et il y a deux ans, un œil s’était déjà brouillé : la maladie touche plusieurs endroits.',
      infm: 'Un infarctus de la moelle s’installe en quelques minutes. Chez elle, ça a mis plusieurs jours.',
      carb12: 'Une carence en B12 évolue sur des mois. Ici, c’est six jours, avec un épisode à l’œil il y a deux ans.',
      tumi: 'Une tumeur de la moelle pousse sur des mois. Six jours, et un œil qui a guéri tout seul, c’est une maladie par poussées.'
    },
    meningiome: {
      meta: 'Une métastase paralyse en quelques jours ou semaines. Chez elle, ça dure depuis dix mois, sans cancer ni amaigrissement.',
      tumi: 'Une tumeur dans la moelle l’élargirait. Ici, la lésion est à côté : elle colle à la dure-mère et repousse la moelle.',
      sep: 'À 66 ans, dix mois d’aggravation continue et une limite nette sous les seins font d’abord chercher quelque chose qui appuie.',
      carb12: 'Une carence en B12 ne donne pas de limite sur le tronc. Elle sent normalement au-dessus des seins, et moins bien en dessous.'
    },
    cervicarth: {
      sla: 'Une SLA respecte la sensibilité et atteint la langue. Lui a des fourmis dans les mains, une décharge en baissant la tête, et une langue normale.',
      sep: 'Une première poussée à 72 ans est exceptionnelle. Son cou est raide depuis des années, et tout s’aggrave par paliers : c’est l’arthrose.',
      meta: 'Il n’a ni cancer ni amaigrissement, et ça dure depuis plus d’un an. Une métastase irait beaucoup plus vite.',
      carb12: 'Une carence en B12 n’abolit pas un réflexe du bras. Chez lui, le réflexe C6 a disparu : il montre l’étage exact, le cou.'
    },
    syringo: {
      tumi: 'Il faut y penser, mais une tumeur prendrait le contraste. Ici, c’est une cavité pleine de liquide, avec une malformation à la base du crâne.',
      sep: 'Une plaque est courte et ne creuse pas la moelle. Une zone en cape qui ne sent plus le chaud depuis deux ans, c’est le centre de la moelle.',
      arthro: 'À 36 ans, l’arthrose n’explique pas une perte isolée du chaud et de la douleur.',
      hernie: 'Une hernie appuie de l’extérieur. Ici, la lésion part du centre : le chaud est perdu, mais la vibration est conservée.'
    },
    b12: {
      sep: 'Une SEP ne commence presque jamais à 70 ans, et ne rend ni pâle ni essoufflée. Elle n’a plus d’estomac, et elle a arrêté ses piqûres.',
      arthro: 'L’arthrose du cou donnerait des signes dans un bras et une compression à l’IRM. Ses bras sont forts, et elle est pâle, essoufflée, sans estomac.',
      diabete: 'Un diabète abîme les nerfs, jamais la moelle. Elle a un Babinski : la moelle est touchée.',
      mag: 'Une IgM anti-MAG ne touche que les nerfs. Un Babinski et des rotuliens vifs viennent de la moelle.'
    },
    infmed: {
      hema: 'Un hématome serre toute la moelle, souvent sous anticoagulant. Lui n’en prend pas, et il sent encore la vibration : seul l’avant est touché.',
      sep: 'Une SEP met des jours à s’installer. Lui, dix minutes.',
      meta: 'Une métastase met des jours ou des semaines. Dix minutes après une douleur déchirante, c’est une artère qui se bouche.',
      sgb: 'Un Guillain-Barré monte en plusieurs jours, sans Babinski. Ici, tout a lâché en dix minutes, avec un Babinski.'
    },
    wallenberg: {
      acfa: 'Son pouls est régulier. Et il a mal à la nuque depuis qu’on lui a manipulé le cou : c’est l’artère qui s’est déchirée.',
      athero: 'À 48 ans, sans antécédent, avec une douleur du cou après une manipulation, c’est la paroi de l’artère qui est en cause.',
      lacun: 'La maladie des petites artères vient d’une longue hypertension et ne fait pas mal au cou. Lui n’a aucun antécédent.',
      sep: 'Une poussée de SEP met des jours. Lui, tout a tourné d’un coup, à 7 heures.'
    },
    reveil: {
      acfa: 'Un caillot du cœur boucherait une grosse artère et toucherait le langage. Son pouls est régulier, et elle trouve ses mots.',
      athero: 'Une carotide serrée toucherait le cortex, le bras plus que la jambe. Ici, face, bras et jambe sont pris autant : c’est profond.',
      hemo: 'Seule l’imagerie peut le dire. Sans saignement à l’image, c’est une petite artère bouchée.',
      dissec: 'Une dissection touche plutôt un sujet jeune, avec une douleur du cou. Elle a 74 ans, aucune douleur, et vingt ans d’hypertension.'
    },
    ait: {
      acfa: 'Son pouls est régulier. Et on entend un souffle au cou, à gauche, du même côté que l’hémisphère touché.',
      epil: 'Une crise ajoute quelque chose : des secousses, des fourmis qui remontent. Lui a perdu d’un coup la main et les mots.',
      migr: 'Une aura s’étend en plusieurs minutes, puis vient le mal de tête. Chez lui, c’était maximal tout de suite, sans mal de tête.',
      lacun: 'Une petite artère profonde ne touche pas le langage. Il disait des mots sans rapport : c’est le cortex.'
    },
    amylose: {
      diabete: 'Il n’est pas diabétique. Et des malaises debout, deux canaux carpiens opérés et un père malade du cœur racontent une autre histoire.',
      alcool: 'Il ne boit pas. Et l’alcool n’explique ni ses deux canaux carpiens, ni son père malade.',
      cmt: 'Une maladie de Charcot est surtout motrice, dès l’enfance. Lui a commencé à 45 ans, par des brûlures et des malaises debout.',
      medic: 'Il ne prend que de la prégabaline, qui n’abîme pas les nerfs.'
    },
    mag: {
      diabete: 'Il n’est pas diabétique, et un diabète donne surtout des brûlures. Lui a perdu l’équilibre, et ses mains tremblent.',
      pidc: 'Une PIDC affaiblit aussi les hanches et les épaules. Sa force est normale : c’est l’extrémité des nerfs qui souffre.',
      cmt: 'Une maladie de Charcot commence jeune, avec d’autres cas dans la famille. Lui a commencé à 65 ans, et personne d’autre n’est touché.',
      carb12: 'Une carence en B12 toucherait aussi la moelle, avec un Babinski. Il n’en a pas.'
    },
    hu: {
      sjog: 'Un Gougerot-Sjögren donne les yeux et la bouche secs, et avance plus lentement. Ici, six semaines, quarante ans de tabac et huit kilos perdus.',
      plat: 'Les sels de platine abîment ces ganglions, mais elle n’a jamais eu de chimiothérapie.',
      mag: 'Une neuropathie anti-MAG est symétrique et met des années. Ici, c’est asymétrique, et six semaines ont suffi.',
      diabete: 'Le diabète commence par les pieds, pareil des deux côtés. Chez elle, une main, puis le pied opposé, et même un coin du ventre.'
    },
    nmmbc: {
      sla: 'Une SLA donnerait des réflexes vifs ou un Babinski, et s’étendrait vite. En trois ans, il n’a que deux nerfs touchés, sans signe central.',
      vascu: 'Une vascularite est brutale et très douloureuse. Lui n’a jamais eu mal, et ça dure depuis trois ans.',
      hnpp: 'Cette maladie touche aussi la sensibilité, aux points d’appui. Lui sent tout, et ses nerfs sont bloqués ailleurs.',
      post: 'Une compression posturale guérit en quelques semaines. La sienne dure depuis trois ans, et il ne dort pas sur son bras.'
    },
    lyme: {
      hernie: 'L’IRM ne montre pas de hernie. Et une hernie ne paralyse pas le visage.',
      diabete: 'Un diabète peut donner cette douleur de cuisse, mais il n’est pas diabétique. Et il a eu une plaque rouge qui s’étendait, après le travail en forêt.',
      meta: 'Une métastase ferait mal en appuyant sur le dos. Le sien est souple et indolore, et le visage est touché en plus.',
      sgb: 'Un Guillain-Barré touche les quatre membres, en miroir, et le liquide reste sans cellules. Ici, une seule racine et un côté du visage.'
    },
    pancoast: {
      hernie: 'Une hernie ferait mal en bougeant le cou, et ne rétrécit pas la pupille. Son cou est libre, et il a un Claude Bernard-Horner.',
      parson: 'Dans ce syndrome, la douleur part en quelques semaines, puis le muscle fond. Lui souffre de plus en plus depuis quatre mois, et il a perdu neuf kilos.',
      postrad: 'Il n’a jamais eu de rayons. Et cette atteinte ne fait presque pas mal.',
      compr: 'Un nerf coincé au coude ou au poignet ne toucherait ni toute la main, ni l’œil.'
    },
    crise: {
      crich: 'Trop de Mestinon donnerait de petites pupilles, de la diarrhée et des muscles qui sautent. Il n’a rien de cela, mais une infection et un antibiotique interdit.',
      sgb: 'Un Guillain-Barré abolirait les réflexes. Les siens sont normaux, et sa myasthénie est connue.',
      botul: 'Le botulisme dilate les pupilles et assèche la bouche. Lui bave, et ses pupilles sont normales.',
      embol: 'Une embolie ne fait ni baver, ni tomber les paupières. Ce sont ses muscles qui lâchent.'
    },
    myosite: {
      statin: 'Elle ne prend pas de statine. Et une statine ne colore ni les paupières, ni les doigts.',
      thyro: 'Une thyroïde malade peut affaiblir les cuisses, mais pas donner des paupières violettes et des plaques rouges sur les doigts.',
      corti: 'Elle ne prend pas de corticoïdes. Et avec eux, les CPK resteraient normales.',
      mya: 'Une myasthénie varie dans la journée. Chez elle, c’est pareil matin et soir, et la peau est touchée.'
    },
    cone: {
      hernie: 'Une hernie plus bas donnerait une queue de cheval, sans Babinski. Il en a un des deux côtés, et la masse est dans la moelle.',
      meta: 'Il n’a pas de cancer, et la lésion est dans la moelle, bien limitée. Une métastase partirait de la vertèbre.',
      infm: 'Un infarctus s’installe en quelques minutes. Lui a mal au dos depuis trois mois.',
      sep: 'Une plaque n’élargit pas autant la moelle et ne saigne pas. Ici, c’est une masse.'
    },
    cmt: {
      pidc: 'Une PIDC commence le plus souvent à l’âge adulte et va par poussées. Elle trébuche depuis l’enfance, et son père a les mêmes pieds.',
      hnpp: 'Cette maladie donne des paralysies passagères après un appui. Chez elle, c’est permanent, aux deux pieds, depuis l’enfance.',
      diabete: 'Elle n’est pas diabétique, et un diabète ne creuse pas les pieds dès l’école primaire.',
      amyl: 'L’amylose commence à l’âge adulte, avec des brûlures et des malaises. Elle n’a presque aucun trouble sensitif.'
    },
    pidc: {
      sgb: 'Un Guillain-Barré atteint son maximum en quatre semaines. Lui s’aggrave encore après quatre mois, avec des hauts et des bas.',
      mag: 'Une neuropathie anti-MAG touche surtout les pieds et l’équilibre. Lui a les cuisses et les épaules aussi faibles que les pieds.',
      cmt: 'Une maladie de Charcot commence jeune et avance très lentement. Lui allait bien il y a cinq mois, et personne n’est touché dans sa famille.',
      lyme: 'Une neuroborréliose fait mal la nuit et remplit le liquide de lymphocytes. Lui n’a pas mal.'
    }
  };

  const AVANT = {
    irmc: 'Une IRM cérébrale ne montre que le cerveau. Si la lésion est dans la moelle ou dans un nerf, elle sera normale et tu auras perdu du temps.',
    tdmc: 'Ce scanner ne montre que le cerveau et ses artères. Il faut déjà une raison de penser que ça vient de là.',
    irmm: 'La moelle se regarde étage par étage : cou, dos, bas du dos. Sans savoir à quelle hauteur chercher, tu peux passer à côté.',
    rx: 'Une radio montre les os, pas la moelle ni les nerfs. Il faut d’abord savoir ce que tu y cherches.',
    tdmt: 'Un scanner du thorax cherche un thymus anormal, une tumeur ou une aorte abîmée. Il faut d’abord un diagnostic qui le justifie.',
    enmg: 'L’ENMG teste les nerfs et les muscles. Si le problème est dans le cerveau ou la moelle, il sera normal.',
    pl: 'Une ponction lombaire peut être dangereuse si la moelle est comprimée. On ne pique pas sans savoir où est la lésion.',
    bio: 'La prise de sang cherche une cause. Elle ne dit pas où est la lésion, et c’est la première question.',
    cpk: 'Les CPK montent quand un muscle souffre. Est-ce que tes signes viennent du muscle ?',
    b12: 'On dose la B12 quand la moelle ou les nerfs souffrent depuis longtemps. Est-ce le cas ici ?',
    achr: 'Ces anticorps sont ceux de la myasthénie. Ils n’ont d’intérêt que si la force lâche à l’effort.',
    gang: 'Ces anticorps visent les nerfs. Il faut d’abord savoir si ce sont les nerfs qui sont malades.',
    vasc: 'Ce bilan cherche une inflammation des vaisseaux. On le demande quand plusieurs nerfs lâchent l’un après l’autre.',
    lyme: 'Cette sérologie n’a de sens que devant un tableau qui ressemble à une neuroborréliose.',
    hu: 'Ces anticorps cherchent un cancer caché. Il faut d’abord un syndrome qui l’évoque.',
    gen: 'Un test génétique cherche une maladie précise. Laquelle, pour l’instant ?',
    bnm: 'Cette biopsie prélève un nerf et laisse une zone endormie pour toujours. On ne la fait pas sans savoir ce qu’on cherche.',
    bgs: 'Cette biopsie cherche une amylose. Qu’est-ce qui t’y fait penser pour l’instant ?',
    bmu: 'On prélève un muscle quand on pense que le muscle est malade. Est-ce ce que disent tes signes ?',
    coeur: 'On cherche la source d’un caillot après un AVC. Il faut d’abord savoir si c’en est un.'
  };
  const MONTRE = {
    irmc: 'Le cerveau : AVC, saignement, tumeur, plaques de SEP.', tdmc: 'Le cerveau et ses artères, en quelques minutes : surtout le sang et les artères bouchées.', irmm: 'La moelle, les racines et les disques, à l’étage que tu choisis.', rx: 'Les os du dos. Ni la moelle, ni les nerfs.', tdmt: 'Les poumons, le thymus, l’aorte.',
    enmg: 'Si l’influx passe bien dans les nerfs, la jonction et les muscles.', pl: 'Le liquide autour de la moelle : infection, inflammation.', bio: 'Les causes générales : diabète, inflammation, foie, protéine anormale.', glyc: 'Une hypoglycémie, qui peut imiter un AVC.', cpk: 'La souffrance des muscles.', b12: 'Une carence en vitamine B12 ou en folates.', achr: 'Les anticorps de la myasthénie.', gang: 'Des anticorps qui attaquent les nerfs.', vasc: 'Une inflammation des vaisseaux, et ce qui la provoque.', lyme: 'Un contact avec la bactérie de Lyme.', hu: 'Des anticorps liés à un cancer caché.', gen: 'Une maladie héréditaire des nerfs.', bnm: 'Un morceau de nerf et de muscle au microscope.', bgs: 'Des dépôts d’amylose, sans couper un nerf.', bmu: 'Un morceau de muscle au microscope.', cv: 'La force de ses muscles respiratoires.', ves: 'L’urine qui reste dans la vessie.', coeur: 'La source d’un caillot : le cœur et les artères du cou.'
  };

  // silhouette : brasD, avbD, mainD, cuisseD, jambeD, piedD (et G), tete, torse
  const M = (l, c) => l.map(x => x + c), deux = l => [...M(l, 'D'), ...M(l, 'G')], BR = ['bras', 'avb', 'main'], JA = ['cuisse', 'jambe', 'pied'];
  const ZONES = {
    diabete: deux(['pied']), sgb: deux(JA), compression: deux(JA), queue: deux(JA), carpien: ['mainD'], ulnaire: ['mainG'], s1: M(JA, 'D'), l5par: ['piedG'], c7: M(['bras', 'avb'], 'D'), myasthenie: ['tete'], avcg: ['tete', ...M(BR, 'D')], vascularite: ['piedD', 'mainG'], radial: ['mainD'], sla: ['mainD'], fibulaire: ['piedD'], alcool: deux(['jambe', 'pied']),
    sep: deux(JA), meningiome: deux(JA), cervicarth: [...deux(['main']), ...deux(JA)], syringo: deux(['avb', 'main']), b12: deux(['jambe', 'pied']), infmed: deux(JA), wallenberg: ['tete'], reveil: [...M(BR, 'D'), ...M(JA, 'D')], ait: ['mainD'], amylose: deux(['jambe', 'pied']), mag: [...deux(['main']), ...deux(['pied'])], hu: deux(['main']), nmmbc: ['mainD'], lyme: ['cuisseD'], pancoast: ['tete', ...M(BR, 'D')], crise: ['torse'], myosite: deux(['cuisse']), cone: ['bassin'], cmt: deux(['pied']), pidc: [...deux(BR), ...deux(JA)]
  };
  return { CAUSE, AVANT, MONTRE, ZONES };
})();
