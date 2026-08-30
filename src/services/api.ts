// import { useAuthStore } from "../stores/auth.store"
// import { env } from "../environments/environment"
// import router from "../router/app.route"
// export async function api<T> (
//   url: string,
//   options: RequestInit = {},
// ): Promise<T>
// {
//   const auth = useAuthStore()

//   const isFormData = options.body instanceof FormData

//   const headers: Record<string, string> = {
//     ...( isFormData ? {} : { "Content-Type": "application/json" } ),
//     ...( options.headers as Record<string, string> ),
//   }

//   if ( auth.token )
//   {
//     headers.Authorization = `Bearer ${ auth.token }`
//   }

//   const targetUrl = env.apiBaseUrl + url

//   try {
//     console.log(`[API Request] ${ options.method || 'GET' } -> ${ targetUrl }`)

//     const res = await fetch( targetUrl, {
//       ...options,
//       headers,
//     } )

//     if ( res.ok )
//     {
//       return res.json() as Promise<T>
//     }

//     if ( res.status === 401 )
//     {
//       const wasLoggedIn = auth.isLoggedIn
//       auth.logout()
//       if ( wasLoggedIn )
//       {
//         router.push( { name: "register" } )
//       }
//       throw new Error( "Session expired." )
//     }

//     let errorMessage = `API error ${ res.status } on ${ url }`
//     try
//     {
//       const body = await res.json()
//       errorMessage = body?.message ?? errorMessage
//     } catch
//     {
//       console.log( "error parsing error body" );
//     }

//     throw new Error( errorMessage )
//   } catch ( err: any ) {
//     console.error( `[API Error] ${ options.method || 'GET' } ${ targetUrl }:`, err )
//     throw err
//   }
// }


import { useAuthStore } from "../stores/auth.store"
import { env } from "../environments/environment"
import router from "../router/app.route"

export async function api<T> (
  url: string,
  options: RequestInit = {},
): Promise<T>
{
  const auth = useAuthStore()

  const isFormData = options.body instanceof FormData

  const headers: Record<string, string> = {
    ...( isFormData ? {} : { "Content-Type": "application/json" } ),
    ...( options.headers as Record<string, string> ),
  }

  if ( auth.token )
  {
    headers.Authorization = `Bearer ${ auth.token }`
  }

  const targetUrl = env.apiBaseUrl + url

  try {
    console.log(`[API Request] ${ options.method || 'GET' } -> ${ targetUrl }`)

    const res = await fetch( targetUrl, {
      ...options,
      headers,
    } )

    if ( res.ok )
    {
      return res.json() as Promise<T>
    }

    if ( res.status === 401 )
    {
      const wasLoggedIn = auth.isLoggedIn
      auth.logout()
      if ( wasLoggedIn )
      {
        router.push( { name: "register" } )
      }
      throw new Error( "Session expired." )
    }

    let errorMessage = `API error ${ res.status } on ${ url }`
    try
    {
      const body = await res.json()
      errorMessage = body?.message ?? errorMessage
    } catch
    {
      console.log( "error parsing error body" );
    }

    throw new Error( errorMessage )
  } catch ( err: any ) {
    console.error( `[API Error] ${ options.method || 'GET' } ${ targetUrl }:`, err )
    throw err
  }
}