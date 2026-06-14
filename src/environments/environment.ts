interface Environment
{
	apiBaseUrl: string
	isProd: boolean
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined

if ( !apiBaseUrl )
{
	throw new Error( "[env] VITE_API_BASE_URL is not defined. Add it to your .env file." )
}

export const env: Environment = {
	apiBaseUrl,
	isProd: import.meta.env.PROD,
}