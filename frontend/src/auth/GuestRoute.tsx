import {Navigate, Outlet} from "react-router-dom"
import { useAuth } from "./useAuth"

export default function GuestRoute(){
    const {user, loading} =useAuth()

    if(loading) return <p>Loading...</p>
    if(user) return <Navigate to="/" replace/>

    return <Outlet/>
}