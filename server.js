const app = require('./src/app');

const port = Number(process.env.PORT) || 5000;

app.listen(port, () => {
  console.log(`Server started on http://localhost:${port}`);
  console.log(`GraphQL available on http://localhost:${port}/graphql`);
});
