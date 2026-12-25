// The map comes in pieces: the centre, in public/data, and others beside it, such as public/data/east. See tools/pieces.py for their outlines.
//   PIECE=east node tools/kerb-ease.mjs      the same tool, for that piece
import path from 'node:path';
import { ROOT } from './serve.mjs';
export const PIECE = process.env.PIECE && process.env.PIECE !== 'centre' ? process.env.PIECE : '';
/** A file of the piece at hand, such as ground.json. */
export const data = name => path.join(ROOT, 'public/data', PIECE, name);
