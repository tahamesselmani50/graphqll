const assert = require('assert/strict');

const app = require('../src/app');

async function requestJson(baseUrl, method, resource, body) {
  const response = await fetch(`${baseUrl}${resource}`, {
    method,
    headers: {
      'Content-Type': 'application/json'
    },
    body: body ? JSON.stringify(body) : undefined
  });

  const text = await response.text();
  let parsedBody = null;

  if (text) {
    try {
      parsedBody = JSON.parse(text);
    } catch (error) {
      parsedBody = text;
    }
  }

  return {
    status: response.status,
    body: parsedBody
  };
}

async function graphql(baseUrl, query, variables = {}) {
  return requestJson(baseUrl, 'POST', '/graphql', { query, variables });
}

async function run() {
  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  const suffix = Date.now().toString();

  try {
    const restUserOne = await requestJson(baseUrl, 'POST', '/users', {
      name: 'Ali Ben Salah',
      email: `ali.${suffix}@example.com`,
      password: '123456'
    });
    assert.equal(restUserOne.status, 201);

    const restUserTwo = await requestJson(baseUrl, 'POST', '/users', {
      name: 'Sara Hamdi',
      email: `sara.${suffix}@example.com`,
      password: 'abcdef'
    });
    assert.equal(restUserTwo.status, 201);

    const graphUsers = await graphql(
      baseUrl,
      `
        query {
          users {
            id
            name
            email
            devices {
              id
            }
          }
        }
      `
    );
    assert.equal(graphUsers.status, 200);
    assert.ok(
      graphUsers.body.data.users.some(
        (user) => user.email === `ali.${suffix}@example.com`
      )
    );
    assert.ok(
      graphUsers.body.data.users.some(
        (user) => user.email === `sara.${suffix}@example.com`
      )
    );

    const restDevice = await requestJson(
      baseUrl,
      'POST',
      `/users/${restUserOne.body.id}/devices`,
      {
        name: 'Dell XPS 13',
        type: 'laptop',
        serialNumber: `REST-${suffix}-001`,
        status: 'active'
      }
    );
    assert.equal(restDevice.status, 201);

    const graphUserWithDevice = await graphql(
      baseUrl,
      `
        query($id: String!) {
          user(id: $id) {
            id
            name
            devices {
              id
              userId
              name
              type
              serialNumber
              status
            }
          }
        }
      `,
      { id: restUserOne.body.id }
    );
    assert.equal(graphUserWithDevice.status, 200);
    assert.ok(
      graphUserWithDevice.body.data.user.devices.some(
        (device) => device.serialNumber === `REST-${suffix}-001`
      )
    );

    const graphUserCreate = await graphql(
      baseUrl,
      `
        mutation($name: String!, $email: String!, $password: String!) {
          addUser(name: $name, email: $email, password: $password) {
            id
            name
            email
          }
        }
      `,
      {
        name: 'Amira K',
        email: `amira.${suffix}@example.com`,
        password: 'graphql123'
      }
    );
    assert.equal(graphUserCreate.status, 200);

    const restUsers = await requestJson(baseUrl, 'GET', '/users');
    assert.equal(restUsers.status, 200);
    assert.ok(
      restUsers.body.some((user) => user.email === `amira.${suffix}@example.com`)
    );

    const graphDeviceCreate = await graphql(
      baseUrl,
      `
        mutation(
          $userId: String!
          $name: String!
          $type: DeviceType!
          $serialNumber: String!
          $status: DeviceStatus!
        ) {
          addDevice(
            userId: $userId
            name: $name
            type: $type
            serialNumber: $serialNumber
            status: $status
          ) {
            id
            userId
            serialNumber
          }
        }
      `,
      {
        userId: graphUserCreate.body.data.addUser.id,
        name: 'iPhone 16',
        type: 'smartphone',
        serialNumber: `GQL-${suffix}-001`,
        status: 'maintenance'
      }
    );
    assert.equal(graphDeviceCreate.status, 200);

    const restDevices = await requestJson(baseUrl, 'GET', '/devices');
    assert.equal(restDevices.status, 200);
    assert.ok(
      restDevices.body.some(
        (device) => device.serialNumber === `GQL-${suffix}-001`
      )
    );

    const graphUserUpdate = await graphql(
      baseUrl,
      `
        mutation($id: String!, $name: String!, $email: String!, $password: String!) {
          updateUser(id: $id, name: $name, email: $email, password: $password) {
            id
            name
            email
          }
        }
      `,
      {
        id: restUserTwo.body.id,
        name: 'Sara Hamdi Updated',
        email: `sara.updated.${suffix}@example.com`,
        password: 'updated-pass'
      }
    );
    assert.equal(graphUserUpdate.status, 200);
    assert.equal(
      graphUserUpdate.body.data.updateUser.email,
      `sara.updated.${suffix}@example.com`
    );

    const restDeviceUpdate = await requestJson(
      baseUrl,
      'PUT',
      `/devices/${restDevice.body.id}`,
      {
        userId: restUserOne.body.id,
        name: 'Dell XPS 13 Plus',
        type: 'laptop',
        serialNumber: `REST-${suffix}-001`,
        status: 'inactive'
      }
    );
    assert.equal(restDeviceUpdate.status, 200);
    assert.equal(restDeviceUpdate.body.status, 'inactive');

    const graphDeviceDelete = await graphql(
      baseUrl,
      `
        mutation($id: String!) {
          deleteDevice(id: $id)
        }
      `,
      { id: graphDeviceCreate.body.data.addDevice.id }
    );
    assert.equal(graphDeviceDelete.status, 200);
    assert.equal(graphDeviceDelete.body.data.deleteDevice, true);

    const restUserDelete = await requestJson(
      baseUrl,
      'DELETE',
      `/users/${restUserOne.body.id}`
    );
    assert.equal(restUserDelete.status, 200);

    const devicesAfterCascade = await requestJson(baseUrl, 'GET', '/devices');
    assert.equal(devicesAfterCascade.status, 200);
    assert.ok(
      devicesAfterCascade.body.every(
        (device) => device.userId !== restUserOne.body.id
      )
    );

    console.log('Verification completed successfully.');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
