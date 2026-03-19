export const USE_MOCK = true;

export const apiClient = {
  get: async (url: string) => {
    throw new Error(`Real API not configured. URL: ${url}`);
  },
  post: async (url: string, _data: unknown) => {
    throw new Error(`Real API not configured. URL: ${url}`);
  },
};
