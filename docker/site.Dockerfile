# The site of the test stack (docker/README.md): the working copy as it is, its
# dependencies and the endpoints of api/. Built and started by docker/stack.mjs.
FROM node:26-slim
WORKDIR /site
COPY package.json package-lock.json ./
# The optional secret: the certificate of a company proxy or of a cloud session.
RUN --mount=type=secret,id=ca,target=/run/ca.pem NODE_EXTRA_CA_CERTS=/run/ca.pem \
  HUSKY=0 npm ci --legacy-peer-deps --no-audit --no-fund
COPY . .
RUN --mount=type=secret,id=ca,target=/run/ca.pem NODE_EXTRA_CA_CERTS=/run/ca.pem NODE_USE_ENV_PROXY=1 \
  sh -c 'node scripts/build-python.mjs && node scripts/build-machine.mjs && node scripts/build-verify-worker.mjs'
EXPOSE 15320
CMD ["node", "docker/site.mjs"]
