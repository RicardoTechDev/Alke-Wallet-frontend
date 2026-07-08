# Alke Wallet - Evaluación Módulo 2

Proyecto frontend de una wallet digital desarrollado con HTML, CSS, JavaScript, Bootstrap y jQuery.

## Credenciales de prueba

- **Correo:** demo@alkewallet.cl
- **Contraseña:** 123456

## Funcionalidades incluidas

- Inicio de sesión con validación de credenciales.
- Menú principal con saldo, resumen financiero y últimos movimientos.
- Depósito de fondos con actualización dinámica del saldo.
- Retiro de fondos con validación de saldo suficiente.
- Agenda de contactos para transferencias.
- Búsqueda y autocompletado de contactos usando jQuery.
- Modal Bootstrap para agregar nuevos contactos.
- Simulación de transferencia de dinero.
- Historial de movimientos con filtro por tipo.
- Persistencia simulada en `localStorage`.
- Diseño responsive con Bootstrap y CSS personalizado.

## Estructura del proyecto

```text
alke-wallet/
├── index.html
├── login.html
├── menu.html
├── deposit.html
├── sendmoney.html
├── transactions.html
├── assets/
│   ├── css/
│   │   └── styles.css
│   ├── img/
│   │   └── logo.svg
│   └── js/
│       └── app.js
└── README.md
```

## Cómo ejecutar

1. Descargar.
2. Abrir `index.html` o `login.html` en el navegador.
3. Iniciar sesión con las credenciales demo.

> Nota: el proyecto utiliza CDN para Bootstrap y jQuery, por lo que se recomienda tener conexión a internet al probarlo.

## Comandos sugeridos para GitHub

```bash
git init
git add .
git commit -m "Proyecto inicial Alke Wallet"
git branch -M main
git remote add origin https://github.com/usuario/alke-wallet.git
git push -u origin main
```
