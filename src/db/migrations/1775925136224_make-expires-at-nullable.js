exports.up = (pgm) => {
  pgm.alterColumn('tokens', 'expires_at', {
    notNull: false,
  });
};

exports.down = (pgm) => {
  pgm.alterColumn('tokens', 'expires_at', {
    notNull: true,
  });
};
