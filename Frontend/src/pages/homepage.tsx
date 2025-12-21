//import { useState } from "react";
import { useNavigate } from 'react-router-dom';
import homeImg from "../assets/pexels-mattycphoto-1113145.jpg";
import "./homepage.css"

type HomePageProps = {
    title: string;
};

export default function HomePage({ title }: HomePageProps) {
    const navigate = useNavigate();
    return (
        <main className="home">
            <section
                className="wallpaper"
                style={{
                    backgroundImage: `linear-gradient(rgba(0,0,0,.55), rgba(0,0,0,.55)), url(${homeImg})`,
                }}
            >
                <div className="wallpaperContent">
                    <h1 className="wallpaperTitle">{title}</h1>
                    <p className="wallpaperubtitle">
                        Identify pests & diseases of your plants
                    </p>

                    <div className="wallpaperActions">
                        <button className="btnPrimary">Explore Pests & Diseases</button>
                        <button className="btnGhost" onClick={() => navigate("/plants")}>Browse Plants</button>
                        <button className="btnPrimary" onClick={() => navigate("/diagnosis")}>Start diagnosis</button>
                    </div>
                </div>
            </section>
        </main>
    );
}

//export default HomePage;