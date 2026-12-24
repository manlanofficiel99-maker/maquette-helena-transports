// Maquette : l'envoi de SMS est neutralisé pour ne pas déranger les vraies agences.
addEventListener('DOMContentLoaded', () => {
  const sms = document.getElementById('sms'), note = document.getElementById('t-n');
  sms.addEventListener('click', e => { e.preventDefault(); note.textContent = 'Maquette : aucun SMS n’est envoyé. Sur le vrai site, votre téléphone ouvrirait le message prêt à envoyer à l’agence.'; });
});
