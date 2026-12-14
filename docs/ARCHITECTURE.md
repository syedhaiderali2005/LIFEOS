# Architecture
One root npm workspace contains `frontend` (Next.js) and `backend` (Express). Browser calls `/api/v1` through Next rewrites. Express owns authentication, authorization, validation and persistence. MongoDB Atlas is the only database and Mongoose is the ODM.
