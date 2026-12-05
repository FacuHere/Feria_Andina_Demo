import "./env";
import { app } from "./app";

const puerto = Number(process.env.PORT ?? 3000);

app.listen(puerto, () => {
  console.log(`API de Feria Andina escuchando en http://localhost:${puerto}`);
});
