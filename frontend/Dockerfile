FROM docker.io/library/node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install
RUN npm install react-scripts@5.0.1

COPY . .

EXPOSE 3000

ENV HOST=0.0.0.0
ENV WATCHPACK_POLLING=true

CMD ["npm", "start"]
