'use client'
import { useAuth } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import ShinyButton from '@/components/ShinyButton'

export default function Home() {
  const { isLoaded, userId } = useAuth()
  const router = useRouter()
  const href = userId ? '/journal' : '/sign-up'

  useEffect(() => {
    if (isLoaded && userId) {
      router.replace('/journal')
    }
  }, [isLoaded, userId, router])

  return (
    <div className="w-screen h-screen bg-slate-950 text-slate-300 flex flex-col justify-center items-center gap-10 md:gap-15">
      <div className="w-full max-w-[90%] md:max-w-[70%] mx-auto">
        <Image
          src="/Reflectify W logo.gif"
          alt="Reflectify Logo"
          width={320}
          height={180}
          className="w-80 md:w-[500px]"
        />
        <div className="text-4xl md:text-5xl font-bold mb-4">
          The Best Journal app out there
        </div>
      </div>
      <div className="w-full max-w-[90%] md:max-w-[70%] mx-auto">
        <p className="text-xl md:text-2xl text-slate-300/50 mb-4">
          This is the best place to keep track of your mood throughout your
          life. All you have to do is be honest.
        </p>
        <div>
          <Link href={href}>
            <div className="w-[150px] md:w-[250px] h-[50px] md:h-auto rounded-lg bg-slate-700/40">
              <ShinyButton text={'Get Started'} />
            </div>
          </Link>
        </div>
      </div>
    </div>
  )
}
