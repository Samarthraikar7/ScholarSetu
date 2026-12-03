export const safeJsonOptions = {
  toJSON: {
    transform(_document, returned) {
      delete returned.passwordHash;
      delete returned.__v;
      return returned;
    },
  },
};
