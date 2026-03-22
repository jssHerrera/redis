import express from 'express'
import multer from 'multer'
import { Queue } from 'bullmq'

const app = express()
const upload = multer({ dest: 'uploads/' })

const queue = new Queue('excel-queue', {
  connection: {
    host: process.env.REDIS_HOST || 'localhost',   // ✅ variable de entorno
    port: process.env.REDIS_PORT || 6379
  }
})

app.post('/upload', upload.single('file'), async (req, res) => {
  try {
    // ✅ valida que llegó un archivo
    if (!req.file) {
      return res.status(400).json({ error: 'No se envió ningún archivo' })
    }

    await queue.add('process-excel', {
      filePath: req.file.path
    })

    return res.json({ message: 'Archivo enviado a procesamiento' })
  } catch (error) {
    console.error('Error al encolar:', error)   // ✅ loguea el error real
    return res.status(500).json({ error: 'Error interno' })
  }
})

app.listen(3000, () => {
  console.log('API corriendo en puerto 3000')
})






// import express from 'express'
// import axios from 'axios'
// import responseTime from 'response-time'
// import { createClient } from "redis";


// const app = express()

// app.use(responseTime())


// const client = await createClient({
//   url: 'redis://localhost:6379'
// })
//   .on("error", (err) => console.log("Redis Client Error", err))



// app.get('/characters', async (req, res) => {
//   try {

//     // Consulta si hay datos
//   const reply = await client.get('character')
//     if(reply) return res.json(JSON.parse(reply))

//       // consulta a la api externa
//     const {data} = await axios.get('https://rickandmortyapi.com/api/character')

//     // Guarda la data en memeoria de redis
//     const saveResult = await client.set('character', JSON.stringify(data))
//     console.log(saveResult);


//     return res.json(data)
//   } catch (error) {
//     return res.status(500).json({ error: 'Error al obtener datos' })
//   }
// })


// app.get('/characters/:id', async (req, res)=>{

//   const {id}= req.params


//   const reply = await client.get(id)
//   if(reply) return res.json(JSON.parse(reply))

//   const {data} = await axios.get(`https://rickandmortyapi.com/api/character/${id}`)

//   const saveResult = await client.set(id, JSON.stringify(data))
//   console.log(saveResult);

//   return res.json(data)

// })

// const main = async() =>{
//   await client.connect()
//   app.listen(3000)
//   console.log('Servidor corriendo en el puerto 3000')
// }

// main()
