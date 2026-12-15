import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PUBLIC_BASE_PATH: { public: true, schema: (input) => input },
	PUBLIC_SERVER: { public: true, schema: (input) => input }
});
