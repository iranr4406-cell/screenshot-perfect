import { createFileRoute, Link } from '@tanstack/react-router';
import { SignIn } from '@/components/moneyhub/sign-in';
import { useAuth } from '@/components/moneyhub/auth-context';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
export const Route=createFileRoute('/auth')({head:()=>({meta:[{title:'Sign in · MoneyHub'},{name:'description',content:'Sign in to your private MoneyHub financial workspace.'},{property:'og:title',content:'Sign in · MoneyHub'},{property:'og:description',content:'Your money, together in one private workspace.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:AuthPage});
function AuthPage(){const {user}=useAuth();return <div className="page-content"><div className="mx-auto max-w-sm py-20"><p className="eyebrow">YOUR PERSONAL FINANCE WORKSPACE</p><h1 className="text-3xl font-bold mb-8">Welcome to MoneyHub<span className="text-primary">.</span></h1>{user?<div className="grid gap-5"><p className="text-muted-foreground">You're signed in. Your finances are ready.</p><Button asChild><Link to="/">Open dashboard<ArrowRight/></Link></Button></div>:<SignIn/>}</div></div>;}
