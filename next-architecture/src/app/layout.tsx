import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import './globals.css'
export const metadata:Metadata={
 title:'Georgia Speaks · Audio tours',
 description:'Location-aware audio tours in Georgia, with downloadable stories and a desktop simulation.'
}
export default function RootLayout({children}:{children:ReactNode}){
 return <html lang="en"><body>{children}</body></html>
}
