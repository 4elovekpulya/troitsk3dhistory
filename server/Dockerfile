FROM node:22-alpine
WORKDIR /app
COPY server/comments.mjs server/photos.mjs server/map-edits.mjs server/models.mjs server/visits.mjs server/
COPY public/data/world.json public/data/world.json
# The server needs only the bounds and the names and addresses of the houses. The whole map would take several times the memory.
RUN node -e "const fs=require('fs'),f='public/data/world.json',{meta,buildings}=JSON.parse(fs.readFileSync(f));fs.writeFileSync(f,JSON.stringify({meta,buildings:buildings.map(({id,address})=>({id,address}))}))"
ENV NODE_ENV=production PORT=8787 COMMENTS_DB_PATH=/data/comments.sqlite
EXPOSE 8787
CMD ["node", "server/comments.mjs"]
