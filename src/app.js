const fs = require('fs');
const path = require('path');
const express = require('express');
const { buildSchema } = require('graphql');
const { createHandler } = require('graphql-http/lib/use/express');

const usersRouter = require('./routes/users');
const devicesRouter = require('./routes/devices');
const graphqlResolvers = require('./graphql/resolvers');
const errorHandler = require('./http/errorHandler');

const app = express();

const schema = buildSchema(
  fs.readFileSync(path.join(__dirname, 'graphql', 'schema.gql'), 'utf8')
);

app.get('/', (req, res) => {
  res.json({
    message: 'TP6 REST/GraphQL with RxDB',
    rest: {
      users: 'GET /users | POST /users',
      user: 'GET /users/:id | PUT /users/:id | DELETE /users/:id',
      devices: 'GET /devices | POST /devices',
      device: 'GET /devices/:id | PUT /devices/:id | DELETE /devices/:id',
      userDevices: 'GET /users/:userId/devices | POST /users/:userId/devices'
    },
    graphql: 'POST /graphql'
  });
});

app.all(
  '/graphql',
  createHandler({
    schema,
    rootValue: graphqlResolvers
  })
);

app.use(express.json());

app.use('/users', usersRouter);
app.use('/devices', devicesRouter);

app.use(errorHandler);

module.exports = app;
