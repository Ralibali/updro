type AuthError = { code?: string | undefined; name?: string | undefined; status?: number | undefined }

export const loginErrorMessage = (error: AuthError): string => {
  if (error.code === 'email_not_confirmed') return 'Din e-postadress är inte bekräftad. Öppna mejlet från Updro eller skicka bekräftelsen igen nedan.'
  if (error.code === 'invalid_credentials') return 'Fel e-postadress eller lösenord. Kontrollera uppgifterna och försök igen.'
  if (error.status === 429 || error.code === 'over_request_rate_limit') return 'För många inloggningsförsök. Vänta en stund och försök igen.'
  if (error.name === 'AuthRetryableFetchError') return 'Inloggningstjänsten kunde inte nås. Kontrollera anslutningen och försök igen.'
  return 'Det gick inte att logga in just nu. Försök igen om en stund.'
}

export const confirmationErrorMessage = (error: AuthError): string => {
  if (error.status === 429 || error.code === 'over_email_send_rate_limit' || error.code === 'over_request_rate_limit') {
    return 'För många bekräftelsemejl har begärts. Vänta en minut innan du försöker igen.'
  }
  return 'Bekräftelsemejlet kunde inte skickas just nu. Försök igen om en stund eller kontakta support.'
}

export const resetRequestErrorMessage = (error: AuthError): string => {
  if (error.status === 429 || error.code === 'over_email_send_rate_limit' || error.code === 'over_request_rate_limit') {
    return 'För många återställningsmejl har begärts. Vänta en minut och försök igen.'
  }
  return 'Återställningslänken kunde inte skickas just nu. Kontrollera anslutningen och försök igen.'
}

export const expiredRecoverySession = (error: AuthError): boolean => error.name === 'AuthSessionMissingError'
  || ['session_not_found', 'session_expired', 'refresh_token_not_found', 'refresh_token_already_used', 'user_not_found', 'bad_jwt', 'otp_expired'].includes(error.code || '')

export const passwordUpdateErrorMessage = (error: AuthError): string => {
  if (expiredRecoverySession(error)) return 'Länken är ogiltig eller har gått ut. Begär en ny återställningslänk nedan.'
  if (error.code === 'same_password') return 'Välj ett annat lösenord än ditt nuvarande.'
  if (error.code === 'weak_password') return 'Lösenordet uppfyller inte säkerhetskraven. Välj ett längre lösenord med bokstäver, siffror och symboler.'
  if (error.status === 429 || error.code === 'over_request_rate_limit') return 'För många försök. Vänta en stund och spara lösenordet igen.'
  return 'Lösenordet kunde inte sparas just nu. Kontrollera anslutningen och försök igen.'
}
