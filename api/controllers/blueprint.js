import Blueprint from '../models/blueprint.js';
import {
  generateConcertDescription,
  generateConcertProgram,
} from '../services/azureOpenAI-langchain.js';
import { getConcertProgramContext } from '../services/supabaseVector-langchain.js';
import {
  getCachedDescription,
  setCachedDescription,
  getCachedProgram,
  setCachedProgram,
} from '../services/cacheService.js';

/**
 * @openapi
 * /blueprint/{id}:
 *  get:
 *   summary: Pridobi predlogo
 *   description: Pridobi podatke o predlogi glede na podani ID
 *   tags: [Blueprints]
 *   parameters:
 *    - name: id
 *      in: path
 *      schema:
 *       type: string
 *       pattern: '^[a-fA-F\d]{24}$'
 *      description: ID predloge
 *      required: true
 *      example: 69241c169859e74cd640a092
 *   responses:
 *    '200':
 *     description: Uspešno pridobljena predloga
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/Blueprint'
 *    '400':
 *     description: Neveljavni podatki
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: predloga s tem ID ne obstaja
 *    '500':
 *     description: Napaka pri pridobivanju izvajalca
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Napaka pri pridobivanju predloge
 */
const getBlueprint = async (req, res) => {
  try {
    if (!/^[a-fA-F\d]{24}$/.test(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Neveljaven ID predloge',
      });
    }

    let blueprint = await Blueprint.findById(req.params.id).exec();

    if (!blueprint) {
      return res.status(400).json({
        success: false,
        message: 'predloga s tem ID ne obstaja',
      });
    }

    return res.status(200).json(blueprint);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Napaka pri pridobivanju predloge',
    });
  }
};

/**
 * @openapi
 * /blueprint:
 *  post:
 *   summary: Dodaj novo predlogo
 *   description: Dodaj novo predlogo z vsemi potrebnimi podatki
 *   tags: [Blueprints]
 *   security:
 *    - jwt: []
 *   requestBody:
 *    description: Podatki o predlogi
 *    required: true
 *    content:
 *     application/x-www-form-urlencoded:
 *      schema:
 *       type: object
 *       properties:
 *        name:
 *         type: string
 *         description: Ime predloge
 *         example: ime-test
 *        type:
 *         type: string
 *         description: Tip predloge
 *         enum: [program, description]
 *         example: program
 *        template:
 *         type: string
 *         example: Primer vsebine
 *        genre:
 *         type: string
 *         description: Žanr
 *         example: pop
 *        description:
 *         type: string
 *         description: Opis predloge
 *         example: predloga za test
 *        isActive:
 *         type: boolean
 *         description: indikator ali je predloga aktivna
 *         example: true
 *       required:
 *        - name
 *        - type
 *        - template
 *   responses:
 *    '200':
 *     description: Uspešno dodana predloga
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/SuccessMessage'
 *       example:
 *        success: true
 *        message: predloga dodana
 *    '400':
 *     description: Neveljavni podatki
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Vsa obvezna polja morjao biti izpolnjena
 *    '409':
 *     description: Obstoječa predloga
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: predloga s tem imenom že obstaja
 *    '500':
 *     description: Napaka pri dodajanju predloge
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Napaka pri dodajanju predloge
 */
const addBlueprint = async (req, res) => {
  try {
    const { name, type, template, genre, description, isActive } = req.body;

    if (!name || !type || !template) {
      return res.status(400).json({
        success: false,
        message: 'Vsa obvezna polja morajo biti izpolnjena',
      });
    }

    const existingBlueprint = await Blueprint.findOne({ name: name });
    if (existingBlueprint) {
      return res.status(409).json({
        success: false,
        message: 'Predloga s tem imenom že obstaja',
      });
    }

    if (type !== 'description' && type !== 'program') {
      return res.status(400).json({
        success: false,
        message: 'Tip predloge mora biti description ali program',
      });
    }

    let added_values = { name: name, type: type, template: template };

    if (genre) {
      added_values.genre = genre;
    }

    if (description) {
      added_values.description = description;
    }

    if (isActive !== undefined && isActive !== '') {
      if (isActive !== 'true' && isActive !== 'false') {
        return res.status(400).json({
          status: false,
          message: 'Polje isActive mora biti tipa boolean',
        });
      }
      added_values.isActive = isActive;
    }

    const newBlueprint = new Blueprint(added_values);
    await newBlueprint.save();

    return res.status(200).json({
      success: true,
      message: 'Predloga dodana',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Napaka pri dodajanju predloge',
    });
  }
};

/**
 * @openapi
 * /blueprint/{id}:
 *  delete:
 *   summary: Izbriši predlogo
 *   description: Izbriši predlogo s podanim ID
 *   tags: [Blueprints]
 *   security:
 *    - jwt: []
 *   parameters:
 *    - name: id
 *      in: path
 *      schema:
 *       type: string
 *       pattern: '^[a-fA-F\d]{24}$'
 *      description: ID predloge
 *      required: true
 *      example: 691b677bb0db4e5828603aff
 *   responses:
 *    '200':
 *     description: predloga izbrisana
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/SuccessMessage'
 *       example:
 *        success: true
 *        message: predloga izbrisana
 *    '400':
 *     description: Neveljavni podatki
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: predloga s tem ID ne obstaja
 *    '500':
 *     description: Napaka pri brisanju predloge
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Napaka pri brisanju predloge
 */
const deleteBlueprint = async (req, res) => {
  try {
    if (!/^[a-fA-F\d]{24}$/.test(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Neveljaven ID predloge',
      });
    }

    const blueprint = await Blueprint.findByIdAndDelete(req.params.id);

    if (!blueprint) {
      return res.status(400).json({
        success: false,
        message: 'Predloga s tem ID ne obstaja',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Predloga izbrisana',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Napaka pri brisanju predloge',
    });
  }
};

/**
 * @openapi
 * /blueprint/{id}:
 *  put:
 *   summary: Posodobi predlogo
 *   description: Posodobitev vrednosti predloge s podanim ID
 *   tags: [Blueprints]
 *   security:
 *    - jwt: []
 *   parameters:
 *    - name: id
 *      in: path
 *      schema:
 *       type: string
 *       pattern: '^[a-fA-F\d]{24}$'
 *      description: ID predloge
 *      required: true
 *      example: 69241c169859e74cd640a092
 *   requestBody:
 *    description: Novi podatki o predlogi
 *    required: true
 *    content:
 *     application/x-www-form-urlencoded:
 *      schema:
 *       type: object
 *       properties:
 *        name:
 *         type: string
 *         description: Ime predloge
 *         example: NOVO IME
 *        type:
 *         type: string
 *         description: tip predloge
 *         enum: [program, description]
 *         example: program
 *        template:
 *         type: string
 *         description: vsebina predloge
 *        genre:
 *         type: string
 *         description: nov žanr
 *         example: pop
 *        description:
 *         type: string
 *         description: opis predloge
 *        isActive:
 *         type: boolean
 *         example: false
 *   responses:
 *    '200':
 *     description: Uspešno posodobljena predloga
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/SuccessMessage'
 *       example:
 *        success: true
 *        message: Predloga posodobljena
 *    '400':
 *     description: Neveljavni podatki
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Predloga s tem ID ne obstaja
 *    '500':
 *     description: Napaka pri posodabljanju predloge
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Napaka pri posodabljanju predloge
 */
const updateBlueprint = async (req, res) => {
  try {
    if (!/^[a-fA-F\d]{24}$/.test(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Neveljaven ID predloge',
      });
    }

    const { name, type, template, genre, description, isActive } = req.body;

    const existingBlueprint = await Blueprint.findOne({ name: name });
    if (existingBlueprint && existingBlueprint._id.toString() !== req.params.id) {
      return res.status(409).json({
        success: false,
        message: 'Predloga s tem imenom že obstaja',
      });
    }

    let blueprint = await Blueprint.findById(req.params.id);
    if (!blueprint) {
      return res.status(400).json({
        success: false,
        message: 'Predloga s tem ID ne obstaja',
      });
    }

    if (name) blueprint.name = name;
    if (template) blueprint.template = template;
    if (genre) blueprint.genre = genre;
    if (description) blueprint.description = description;

    if (type) {
      if (type !== 'description' && type !== 'program') {
        return res.status(400).json({
          success: false,
          message: 'Tip predloge mora biti description ali program',
        });
      }
      blueprint.type = type;
    }

    if (isActive !== undefined && isActive !== '') {
      if (isActive !== 'true' && isActive !== 'false') {
        return res.status(400).json({
          status: false,
          message: 'Polje isActive mora biti tipa boolean',
        });
      }
      blueprint.isActive = isActive;
    }

    await blueprint.save();

    return res.status(200).json({
      success: true,
      message: 'Predloga posodobljena',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Napaka pri posodabljanju predloge',
    });
  }
};

/**
 * @openapi
 * /blueprint/generate-description:
 *  post:
 *   summary: Generiraj opis koncerta z AI
 *   description: Uporabi Azure OpenAI GPT za generiranje privlačnega opisa koncerta
 *   tags: [Blueprints]
 *   security:
 *    - jwt: []
 *   requestBody:
 *    description: Podatki o koncertu za generiranje opisa
 *    required: true
 *    content:
 *     application/json:
 *      schema:
 *       type: object
 *       properties:
 *        title:
 *         type: string
 *         description: Naslov koncerta
 *         example: Rock Night Ljubljana
 *        artists:
 *         type: array
 *         items:
 *          type: string
 *         description: Seznam izvajalcev
 *         example: ["The Rockers", "Electric Band"]
 *        genre:
 *         type: string
 *         description: Žanr koncerta
 *         enum: [rock, pop, metal, electronic, jazz, classical, hip-hop, folk, indie]
 *         example: rock
 *        venue:
 *         type: string
 *         description: Lokacija koncerta
 *         example: Cvetličarna Ljubljana
 *        date:
 *         type: string
 *         format: date
 *         description: Datum koncerta
 *         example: 2025-06-15
 *       required:
 *        - title
 *        - artists
 *        - genre
 *        - venue
 *        - date
 *   responses:
 *    '200':
 *     description: Uspešno generiran opis
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         message:
 *          type: string
 *          example: Opis uspešno generiran
 *         data:
 *          type: object
 *          properties:
 *           description:
 *            type: string
 *            example: Pridružite se nam na nepozabnem rock večeru...
 *    '400':
 *     description: Neveljavni podatki
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Vsa obvezna polja morajo biti izpolnjena
 *    '500':
 *     description: Napaka pri generiranju
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Napaka pri generiranju opisa
 */
const generateDescription = async (req, res) => {
  try {
    const { title, artists, genre, venue, date } = req.body;

    // Validacija
    if (
      !title ||
      !artists ||
      !Array.isArray(artists) ||
      artists.length === 0 ||
      !genre ||
      !venue ||
      !date
    ) {
      return res.status(400).json({
        success: false,
        message: 'Vsa obvezna polja morajo biti izpolnjena (title, artists, genre, venue, date)',
      });
    }

    // Validacija dolžine
    if (title.length > 200) {
      return res.status(400).json({
        success: false,
        message: 'Naslov je predolg (max 200 znakov)',
      });
    }

    if (venue.length > 200) {
      return res.status(400).json({
        success: false,
        message: 'Lokacija je predolga (max 200 znakov)',
      });
    }

    // Validacija žanra
    const validGenres = [
      'rock',
      'pop',
      'metal',
      'electronic',
      'jazz',
      'classical',
      'hip-hop',
      'folk',
      'indie',
    ];
    if (!validGenres.includes(genre)) {
      return res.status(400).json({
        success: false,
        message: `Neveljaven žanr. Dovoljeni: ${validGenres.join(', ')}`,
      });
    }

    console.log(' Generiranje opisa za koncert:', title);

    // Preveri cache
    const requestData = { title, artists, genre, venue, date };
    const cachedDescription = getCachedDescription(requestData);
    if (cachedDescription) {
      console.log('Cache HIT: Opis najden v predpomnilniku');
      return res.status(200).json({
        success: true,
        message: 'Opis uspešno generiran (iz predpomnilnika)',
        data: {
          description: cachedDescription,
        },
      });
    }

    // Generiraj opis z AI (LangChain)
    const description = await generateConcertDescription(requestData);

    // Shrani v cache
    setCachedDescription(requestData, description);

    return res.status(200).json({
      success: true,
      message: 'Opis uspešno generiran',
      data: {
        description,
      },
    });
  } catch (error) {
    console.error('Napaka pri generiranju opisa:', error);
    return res.status(500).json({
      success: false,
      message: 'Napaka pri generiranju opisa. Poskusite ponovno.',
    });
  }
};

/**
 * @openapi
 * /blueprint/generate-program:
 *  post:
 *   summary: Generiraj program koncerta z AI RAG
 *   description: Uporabi RAG pristop (Supabase vector search + Azure OpenAI GPT) za generiranje detajlnega programa
 *   tags: [Blueprints]
 *   security:
 *    - jwt: []
 *   requestBody:
 *    description: Podatki o koncertu za generiranje programa
 *    required: true
 *    content:
 *     application/json:
 *      schema:
 *       type: object
 *       properties:
 *        genre:
 *         type: string
 *         description: Žanr koncerta
 *         enum: [rock, pop, metal, electronic, jazz, classical, hip-hop, folk, indie]
 *         example: rock
 *        venue:
 *         type: string
 *         description: Lokacija koncerta
 *         example: Arena Zagreb
 *        transportOptions:
 *         type: array
 *         items:
 *          type: string
 *         description: Možnosti prevoza
 *         example: ["avtobus"]
 *       required:
 *        - genre
 *        - venue
 *        - transportOptions
 *   responses:
 *    '200':
 *     description: Uspešno generiran program
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         message:
 *          type: string
 *          example: Program uspešno generiran
 *         data:
 *          type: object
 *          properties:
 *           program:
 *            type: string
 *            example: "08:00 - Odhod iz Ljubljane\n10:00 - Prihod v Zagreb..."
 *           similarBlueprints:
 *            type: array
 *            description: Uporabljeni podobni blueprinti (za debugging)
 *            items:
 *             type: object
 *             properties:
 *              name:
 *               type: string
 *              similarity:
 *               type: number
 *    '400':
 *     description: Neveljavni podatki
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Vsa obvezna polja morajo biti izpolnjena
 *    '500':
 *     description: Napaka pri generiranju
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Napaka pri generiranju programa
 */
const generateProgram = async (req, res) => {
  try {
    const { genre, venue, transportOptions, stops } = req.body;

    // Validacija
    if (
      !genre ||
      !venue ||
      !transportOptions ||
      !Array.isArray(transportOptions) ||
      transportOptions.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Vsa obvezna polja morajo biti izpolnjena (genre, venue, transportOptions)',
      });
    }

    // Validacija dolžine
    if (venue.length > 200) {
      return res.status(400).json({
        success: false,
        message: 'Lokacija je predolga (max 200 znakov)',
      });
    }

    // Validacija žanra
    const validGenres = [
      'rock',
      'pop',
      'metal',
      'electronic',
      'jazz',
      'classical',
      'hip-hop',
      'folk',
      'indie',
    ];
    if (!validGenres.includes(genre)) {
      return res.status(400).json({
        success: false,
        message: `Neveljaven žanr. Dovoljeni: ${validGenres.join(', ')}`,
      });
    }

    console.log('🤖 RAG generiranje programa:', { genre, venue, transportOptions, stops });

    // Preveri cache (brez stops - preveč specifično)
    const requestData = { genre, venue, transportOptions };
    const cachedProgram = getCachedProgram(requestData);
    if (cachedProgram) {
      console.log('Cache HIT: Program najden v predpomnilniku');
      return res.status(200).json({
        success: true,
        message: 'Program uspešno generiran (iz predpomnilnika)',
        data: {
          program: cachedProgram,
          similarBlueprints: [], // Empty za cache hit - ne rabimo ponovno iskat
        },
      });
    }

    // 1. RAG: Najdi podobne blueprinte (LangChain)
    const similarBlueprints = await getConcertProgramContext(requestData);

    if (!similarBlueprints || similarBlueprints.length === 0) {
      console.warn('Ni najdenih podobnih blueprintov');
      return res.status(400).json({
        success: false,
        message: 'Ni najdenih podobnih programov za ta žanr. Poskusite drugačen žanr ali lokacijo.',
      });
    }

    console.log(`Najdenih ${similarBlueprints.length} podobnih blueprintov`);

    // 2. Generiraj program z AI + RAG kontekstom (LangChain)
    // Dodaj stops za točne čase
    const programData = { ...requestData, stops: stops || [] };
    const program = await generateConcertProgram(programData, similarBlueprints);

    // Shrani v cache
    setCachedProgram(requestData, program);

    return res.status(200).json({
      success: true,
      message: 'Program uspešno generiran',
      data: {
        program,
        similarBlueprints: similarBlueprints.map((bp) => ({
          name: bp.metadata.name,
          genre: bp.metadata.genre,
          similarity: bp.similarity,
        })),
      },
    });
  } catch (error) {
    console.error('Napaka pri generiranju programa:', error);
    return res.status(500).json({
      success: false,
      message: 'Napaka pri generiranju programa. Poskusite ponovno.',
    });
  }
};

export default {
  getBlueprint,
  addBlueprint,
  deleteBlueprint,
  updateBlueprint,
  generateDescription,
  generateProgram,
};
