/* =========================================================
   PRODE CULS · configuración
   Todo lo que se cambia sin tocar la lógica está acá:
   fixture, horarios de cierre, preguntas, premios y textos.
   ========================================================= */

window.CONFIG = {
  // Conexión a Supabase. La clave "publishable" es pública: puede ir acá.
  // (Nunca pegar acá la clave "secret" / "service_role".)
  // Si se dejan vacías, la web vuelve al MODO DEMO.
  SUPABASE_URL: "https://wdhtvaybbiawzvpjgbap.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_WEv3LMJcMp6Ejqp3x7i7zw_PxU4FyLg",

  INSTAGRAM: "culshockey",
  WEB: "https://culshockey.com.ar",
  EVENTO: "Pro League",
  SEDE: "Córdoba",
  FECHAS: "08—13.12",

  // Exigir la casilla "Sigo a @culshockey" para poder enviar el prode
  EXIGIR_SEGUIR: true,       // seguir a @culshockey es requisito para participar (bases, punto 4)

  // Premios (bases, puntos 7 y 8)
  SORTEO_MIN_PUNTOS: 5,      // entran al sorteo del día quienes hacen 5 puntos o más en la jornada
                             // (si nadie llega, entran quienes hicieron el puntaje más alto)
  TOP_SPONSOREO: 1,          // el primero de la tabla general gana el año de sponsoreo

  // Puntaje
  PUNTOS: { ganador: 1, exacto: 3, cuarto: 1, jornadaPerfecta: 2 },

  EQUIPOS: { ARG: "Argentina", CHN: "China", GBR: "Gran Bretaña", FRA: "Francia" },

  /* FIXTURE OFICIAL de la ventana de Córdoba (horario argentino).
     "dia" es la fecha de la jornada y "hora" la de inicio de cada partido (hora argentina).
     Cada partido se cierra justo a la hora en que empieza.
     "foco" mueve el encuadre de la foto; "trama: 0" saca la trama de puntos en esa jornada. */
  JORNADAS: [
    { n: 1, fecha: "Mar 08.12", dia: "2026-12-08", img: "j1", color: "verde", trama: 0, foco: "35% 50%",
      titulo: ["Quedarte", "quieto no", "es una", "opción."],
      partidos: [
        { id: "1a", cat: "Masculino", local: "FRA", visita: "GBR", hora: "19:00" },
        { id: "1b", cat: "Femenino", local: "CHN", visita: "GBR", hora: "21:30" } ] },
    { n: 2, fecha: "Mié 09.12", dia: "2026-12-09", img: "j2", color: "verde",
      titulo: ["El corazón", "también", "juega."],
      partidos: [
        { id: "2a", cat: "Los Leones", local: "ARG", visita: "FRA", hora: "19:00" },
        { id: "2b", cat: "Las Leonas", local: "ARG", visita: "CHN", hora: "21:30" } ] },
    { n: 3, fecha: "Jue 10.12", dia: "2026-12-10", img: "j3", color: "rojo",
      titulo: ["El disfrute", "es parte de", "la estrategia/"],
      partidos: [
        { id: "3a", cat: "Los Leones", local: "ARG", visita: "GBR", hora: "19:00" },
        { id: "3b", cat: "Las Leonas", local: "ARG", visita: "GBR", hora: "21:30" } ] },
    { n: 4, fecha: "Vie 11.12", dia: "2026-12-11", img: "j4", color: "verde", trama: 0, foco: "0% 50%",
      titulo: ["No jugás", "contra otros.", "Jugás con", "otros."],
      partidos: [
        { id: "4a", cat: "Masculino", local: "GBR", visita: "FRA", hora: "19:00" },
        { id: "4b", cat: "Femenino", local: "GBR", visita: "CHN", hora: "21:30" } ] },
    { n: 5, fecha: "Sáb 12.12", dia: "2026-12-12", img: "j5", color: "claro",
      titulo: ["Exhalá", "la presión."],
      partidos: [
        { id: "5a", cat: "Los Leones", local: "ARG", visita: "FRA", hora: "19:00" },
        { id: "5b", cat: "Las Leonas", local: "ARG", visita: "CHN", hora: "21:30" } ] },
    { n: 6, fecha: "Dom 13.12", dia: "2026-12-13", img: "j6", color: "rojo", trama: 0, foco: "50% 30%",
      titulo: ["Ganar el", "partido y ganar", "amigos/"],
      partidos: [
        { id: "6a", cat: "Los Leones", local: "ARG", visita: "GBR", hora: "19:00" },
        { id: "6b", cat: "Las Leonas", local: "ARG", visita: "GBR", hora: "21:30" } ] }
  ],

  /* Historias entre jornadas. La pregunta del final NO suma puntos ni desempata, pero es obligatoria.
     "foco" mueve el encuadre de la foto (posición horizontal y vertical). "alResponder" se muestra cuando la persona acierta. Si se equivoca, tiene que elegir la correcta para seguir.
     "correcta" hay que confirmarla con CULS antes de publicar (null = sin definir). */
  HISTORIAS: [
    { n: 1, img: "h1", cap: "El origen", color: "inv",
      titulo: ["Creímos que", "todo estaba", "inventado."],
      lineas: [["Y aparecieron ellos."], ["Jordan, Aymar, Federer, Woods, Messi, Biles."], ["Irrumpieron en sus deportes", 1], ["y cambiaron el juego.", 1], ["Siempre soñamos con evolucionar el hockey."], ["Con reescribir la forma en que lo vivimos."]],
      bajada: "Así nace CULS: una marca de hockey hecha por gente que juega, para que el deporte se viva con más libertad.",
      pregunta: "¿En qué año nace CULS?", opciones: ["2023", "2024", "2025", "2026"], correcta: "2026" },
    { n: 2, img: "h2", cap: "La marca", color: "rojo", logo: true, foco: "50% 22%",
      titulo: ["Mirá bien", "el logo."],
      bajada: "El logo de CULS es un bloque compacto de letras con bordes redondeados. Si lo mirás de nuevo, la C y la línea de abajo dibujan algo que conocés muy bien.",
      pregunta: "¿Qué se esconde en el logo de CULS?", opciones: ["Una pelota", "Un palo de hockey", "Un arco", "Una cancha"], correcta: "Un palo de hockey" },
    { n: 3, img: "h3", cap: "El producto", color: "verde",
      titulo: ["La receta", "CULS/"],
      bajada: "Cada palo CULS tiene una receta propia, creada con nuestra fábrica prueba tras prueba. Una línea para cada momento de tu juego.",
      pregunta: "¿Qué indica el número en el nombre de cada palo (Champa 98, Purma 95, Famatina 75)?",
      opciones: ["El % de carbono", "El peso", "El largo", "El año del modelo"], correcta: "El % de carbono",
      alResponder: "Más carbono, más potencia. Menos carbono, más control. Elegí el tuyo según cómo jugás." },
    { n: 4, img: "h4", cap: "La comunidad", color: "inv",
      titulo: ["Dentro de", "la cancha 11."],
      lineas: [["Entendimos que jugar no era solo competir,"], ["sino también movernos, relajarnos", 1], ["y disfrutar.", 1], ["Que sumar puntos era tan importante"], ["como sumar amigos."]],
      bajada: "Por eso este prode: para que la Pro League también se juegue afuera de la cancha.",
      pregunta: "Completá: «Dentro de la cancha 11. Afuera…»", opciones: ["los suplentes", "muchos más", "el DT", "nadie"], correcta: "muchos más" },
    { n: 5, img: "h5", cap: "Hecho acá", color: "claro",
      titulo: ["Calidad y", "calidez", "argentina."],
      lineas: [["CULS nace en suelo argentino"], ["y busca transmitir al mundo"], ["la pasión, la unión y la calidez", 1], ["con la que vivimos el hockey,"], ["adentro y afuera de la cancha."]],
      bajada: "Productos hechos en Argentina, para que juegues como un argentino.",
      pregunta: "CULS viene de Cultura Sur. ¿Qué significa esto para nosotros?",
      opciones: ["Una forma de vivir el deporte y la vida: con libertad, creatividad y conexión con las personas y los lugares que nos inspiran", "Competir para ganar, siempre", "El hockey de siempre: tradición y disciplina", "Una marca premium, para pocos"],
      correcta: "Una forma de vivir el deporte y la vida: con libertad, creatividad y conexión con las personas y los lugares que nos inspiran" }
  ]
};

// Hora de inicio (= cierre) de cada partido, armada a partir del día y la hora. No hace falta tocar esto.
window.CONFIG.JORNADAS.forEach(j => j.partidos.forEach(p => { p.inicio = j.dia + "T" + p.hora + ":00-03:00"; }));
