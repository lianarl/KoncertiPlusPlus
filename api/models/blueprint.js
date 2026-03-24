import mongoose from 'mongoose';

/**
 * @openapi
 * components:
 *  schemas:
 *   Blueprint:
 *    type: object
 *    description: Schema for a blueprint template used for generating concert descriptions and programs.
 *    properties:
 *     _id:
 *      type: string
 *      description: <b>Unique identifier</b> of blueprint
 *      example: 507f1f77bcf86cd799439015
 *     name:
 *      type: string
 *      description: <b>Name</b> of the blueprint template
 *      example: "Concert Program Template"
 *     type:
 *      type: string
 *      description: <b>Type</b> of the blueprint (program or description)
 *      enum: [program, description]
 *      example: "program or description"
 *     template:
 *      type: string
 *      description: <b>Template content</b> used for generating concert details
 *      example: "Program:\nOdhod z avtobusom na dan koncerta iz:\n- Ljubljane (parkirišče pred Odisejo v BTC-ju) ob 15.30 uri\n- Grosuplja (bencinski servis Logo zraven izvoza na avtocesto) ob 15.50 uri\n- Novega mesta (avtobusno postajališče ob glavni cesti pred Qlandijo - Supernovo) ob 16.20 uri\n- Čateža (počivališče Grič na avtocesti) ob 17.00 uri\nV Zagreb prispemo okoli 18.00 ure. Do začetka koncerta prosto.\nOdhod iz Zagreba pol ure po koncu koncerta. V odhodna mesta pridemo v nočnih urah.\n"
 *     genre:
 *      type: string
 *      description: <b>Genre</b> associated with the blueprint (optional)
 *      example: "rock"
 *     description:
 *      type: string
 *      description: <b>Description</b> of the blueprint template
 *      example: "Template for generating concert programs with bus departure details."
 *     isActive:
 *      type: boolean
 *      description: <b>Indicates if the blueprint is active</b>
 *      example: true
 *     usageCount:
 *      type: number
 *      description: <b>Number of times the blueprint has been used</b>
 *      example: 10
 *     createdAt:
 *      type: string
 *      format: date-time
 *      description: <b>Creation date</b> of the blueprint
 *      example: 2024-06-01T12:00:00Z
 *     updatedAt:
 *      type: string
 *      format: date-time
 *      description: <b>Last update date</b> of the blueprint
 *      example: 2024-06-15T15:30:00Z
 *    required:
 *    - _id
 *    - name
 *    - type
 *    - template
 *    - description
 *    - genre
 *    - isActive
 *    - createdAt
 *    - updatedAt
 */

// Skupna shema za opis in program koncerta, ki jo pošljemo LLM-ju za generiranje vsebine glej concert_detail.html in admin_add_concert.html
const llmBlueprintSchema = new mongoose.Schema({
  name: {
    // ime predloge
    type: String,
    required: [true, 'Blueprint je obvezen'],
    unique: true,
    trim: true,
  },

  type: {
    // tip predloge
    type: String,
    required: [true, 'Blueprint tip je obvezen'],
    enum: {
      values: ['program', 'description'],
      message: "Tip mora biti 'program' ali 'description'",
    },
  },

  template: {
    // vsebina predloge
    /*
    PRIMER ZA PROGRAM:
    Program
    Odhod z avtobusom na dan koncerta iz:
    - Ljubljane (parkirišče pred Odisejo v BTC-ju) ob 15.30 uri
    - Grosuplja (bencinski servis Logo zraven izvoza na avtocesto) ob 15.50 uri
    - Novega mesta (avtobusno postajališče ob glavni cesti pred Qlandijo - Supernovo) ob 16.20 uri
    - Čateža (počivališče Grič na avtocesti) ob 17.00 uri
    V Zagreb prispemo okoli 18.00 ure. Do začetka koncerta prosto.
    Odhod iz Zagreba pol ure po koncu koncerta. V odhodna mesta pridemo v nočnih urah.
    
    PRIMER ZA OPIS:
    Louis Tomlinson se vrača z novo svetovno turnejo, ki bo postregla z vrhunskim nastopom 
    in novimi pesmimi z albuma Faith in the Future. Pripravite se na izjemno doživetje v živo, 
    kjer boste občutili čustva in energijo enega najbolj priljubljenih glasbenikov današnjega časa.
    */
    type: String,
    required: [true, 'Template je obvezen'],
    trim: true,
  },

  genre: {
    // zanr, ce bomo rabli
    type: String,
    trim: true,
    lowercase: true,
  },

  description: {
    // opis predloge
    type: String,
    trim: true,
  },

  isActive: {
    // ali je predloga aktivna
    type: Boolean,
    default: true,
  },

  usageCount: {
    // stevilo uporab te predloge (za statistiko)
    type: Number,
    default: 0,
    min: 0,
  },

  createdAt: {
    // datum nastanka
    type: Date,
    default: Date.now,
  },

  updatedAt: {
    // zadnja posodobitev
    type: Date,
    default: Date.now,
  },
});

// posodobi datum zadnje posodobitve
llmBlueprintSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

export default mongoose.model('LLMBlueprint', llmBlueprintSchema, 'llmblueprints'); // ime modela je LLMBlueprint ime zbirke (collection v mongo bazi) pa llmblueprints
