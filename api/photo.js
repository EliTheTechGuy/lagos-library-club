import { handle, body, savePhoto } from './_lib.js';

// POST {id, sizes: {500, 960, full}} with base64 JPEGs made in the browser.
export default handle(async req => savePhoto(await body(req)), { method: 'POST' });
