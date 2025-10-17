const apiKey = "f9c13b161670c9c83993c96585946acb";
let chartAtual = null;
let chartDestino = null;

function hideInitialPanel() {
    const panel = document.querySelector(".selection-panel");
    if (panel) panel.classList.add("hidden");

    const comparisonContainer = document.querySelector(".comparison-container");
    if (comparisonContainer) {
        comparisonContainer.classList.remove("hidden");
    }
}

function showAlert(message) {
    const alertDiv = document.getElementById("alert");
    if (!alertDiv) return;
    alertDiv.textContent = message;
    alertDiv.classList.remove("hidden");
    setTimeout(() => alertDiv.classList.add("hidden"), 4000);
}

function atualizarGraficoDiario(prefix, dataList, titulo) {
    const canvas = document.getElementById(`hourly-chart-${prefix}`);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    if (prefix === "atual" && chartAtual) chartAtual.destroy();
    if (prefix === "destino" && chartDestino) chartDestino.destroy();

    const dadosDoDia = dataList.slice(0, 10);

    const labels = dadosDoDia.map(item => {
        const date = new Date(item.dt * 1000);
        return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    });

    const tempMax = dadosDoDia.map(item => Math.round(item.main.temp_max));
    const tempMin = dadosDoDia.map(item => Math.round(item.main.temp_min));

    const overallMin = Math.min(...tempMin);
    const overallMax = Math.max(...tempMax);
    const suggestedMin = Math.floor(overallMin / 2) * 2 - 2;
    const suggestedMax = Math.ceil(overallMax / 2) * 2 + 2;

    const chart = new Chart(ctx, {
        type: "line",
        data: {
            labels: labels,
            datasets: [
                {
                    label: "Temperatura Máxima (°C)",
                    data: tempMax,
                    borderColor: "#ff8c42",
                    backgroundColor: "rgba(255, 140, 66, 0.25)",
                    fill: true,
                    tension: 0.4,
                    pointRadius: 4,
                    pointBackgroundColor: "#ff8c42",
                    borderWidth: 2,
                    order: 2
                },
                {
                    label: "Temperatura Mínima (°C)",
                    data: tempMin,
                    borderColor: "#3b82f6",
                    backgroundColor: "rgba(59, 130, 246, 0.25)",
                    fill: true,
                    tension: 0.4,
                    pointRadius: 4,
                    pointBackgroundColor: "#3b82f6",
                    borderWidth: 2,
                    order: 1
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: titulo,
                    color: "#ffffff",
                    font: { size: 14, weight: "bold" }
                },
                legend: {
                    labels: {
                        color: "#ffffff",
                        font: { size: 12 }
                    }
                }
            },
            scales: {
                y: {
                    min: suggestedMin,
                    max: suggestedMax,
                    ticks: { color: "#ffffff", font: { size: 11 } },
                    grid: { color: "rgba(255,255,255,0.1)" }
                },
                x: {
                    ticks: { color: "#ffffff", font: { size: 11 } },
                    grid: { color: "rgba(255,255,255,0.1)" }
                }
            }
        }
    });

    if (prefix === "atual") chartAtual = chart;
    if (prefix === "destino") chartDestino = chart;

    chart.resize();
}

function formatarHora(timestamp, timezone) {
    const date = new Date((timestamp + timezone) * 1000);
    return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
}

async function buscarClima(query, tipo = "atual", isCoords = false) {
    let url;
    if (isCoords) {
        const [lat, lon] = query.split(',');
        url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric&lang=pt_br`;
    } else {
        url = `https://api.openweathermap.org/data/2.5/weather?q=${query}&appid=${apiKey}&units=metric&lang=pt_br`;
    }

    const prefix = tipo === "atual" ? "atual" : "destino";
    let weatherContent;

    if (prefix === "atual") {
        weatherContent = document.querySelector(`#weather-atual .weather-content-atual`);
    } else {
        weatherContent = document.querySelector(`#weather-destino .weather-content`);
    }
    
    if (weatherContent) weatherContent.classList.add('hidden'); 

    try {
        const resposta = await fetch(url);
        if (!resposta.ok) throw new Error("Cidade não encontrada ou erro na API.");
        const data = await resposta.json();
        
        if (tipo === "atual" && isCoords) {
            const inputAtual = document.getElementById("city_name_atual");
            if (inputAtual) {
                inputAtual.readOnly = false; 
                inputAtual.value = `${data.name}, ${data.sys.country}`;
            }
        }
        
        atualizarPainel(data, tipo);

        if (weatherContent) weatherContent.classList.remove('hidden');

    } catch (error) {
        if (tipo === "atual") {
             const inputAtual = document.getElementById("city_name_atual");
             if (inputAtual) {
                 inputAtual.placeholder = "Digite a cidade ou use sua localização";
                 if(isCoords) inputAtual.value = '';
             }
        }

        showAlert("Erro ao buscar dados: " + error.message);
        
        if (weatherContent) weatherContent.classList.add('hidden');
        
        const input = document.getElementById(`city_name_${prefix}`);
        if (input && prefix === "atual") {
            input.readOnly = false;
        }
    }
}

function atualizarPainel(data, tipo) {
    const prefix = tipo === "atual" ? "atual" : "destino";
    
    let weatherContent;
    if (prefix === "atual") {
        weatherContent = document.querySelector(`#weather-atual .weather-content-atual`);
    } else {
        weatherContent = document.querySelector(`#weather-destino .weather-content`);
    }

    if (weatherContent) weatherContent.classList.remove('hidden');


    const elements = {
        title: document.getElementById(`title-${prefix}`),
        temp_value: document.getElementById(`temp_value-${prefix}`),
        temp_description: document.getElementById(`temp_description-${prefix}`),
        temp_max: document.getElementById(`temp_max-${prefix}`),
        temp_min: document.getElementById(`temp_min-${prefix}`),
        humidity: document.getElementById(`humidity-${prefix}`),
        wind: document.getElementById(`wind-${prefix}`),
        feels_like: document.getElementById(`feels_like-${prefix}`),
        sunrise: document.getElementById(`sunrise-${prefix}`),
        sunset: document.getElementById(`sunset-${prefix}`),
        temp_img: document.getElementById(`temp_img-${prefix}`)
    };
    
    const { 
        title, temp_value, temp_description, temp_img, 
        temp_max, temp_min, humidity, wind, 
        feels_like, sunrise, sunset 
    } = elements;

    if (title) title.textContent = `${data.name}, ${data.sys.country}`;
    if (temp_value) temp_value.textContent = `${Math.round(data.main.temp)}°`;
    if (temp_description) temp_description.textContent = data.weather[0].description;
    
    if (temp_img) temp_img.src = `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`;

    if (temp_max) temp_max.textContent = `${Math.round(data.main.temp_max)}°C`;
    if (temp_min) temp_min.textContent = `${Math.round(data.main.temp_min)}°C`;
    if (humidity) humidity.textContent = `${data.main.humidity}%`;
    if (wind) wind.textContent = `${(data.wind.speed * 3.6).toFixed(1)} km/h`;
    if (feels_like) feels_like.textContent = `${Math.round(data.main.feels_like)}°C`;
    if (sunrise) sunrise.textContent = formatarHora(data.sys.sunrise, data.timezone);
    if (sunset) sunset.textContent = formatarHora(data.sys.sunset, data.timezone);

    buscarPrevisao(data.coord.lat, data.coord.lon, prefix); 
    
    setTimeout(() => {
        if (prefix === "destino" && chartDestino) {
            chartDestino.resize();
        } else if (prefix === "atual" && chartAtual) {
            chartAtual.resize();
        }
    }, 100); 
}

async function buscarPrevisao(lat, lon, prefix) {
    try {
        const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric&lang=pt_br`;
        const resposta = await fetch(url);
        if (!resposta.ok) throw new Error("Erro na previsão semanal.");
        const data = await resposta.json();
        
        // 1. ATUALIZA O GRÁFICO
        atualizarGraficoDiario(prefix, data.list, prefix === "atual" ? 
            "Variação de Temperatura nas Próximas Horas" : "Variação de Temperatura do Destino");

        // 2. PROCESSAMENTO PARA A PREVISÃO SEMANAL (6 DIAS)
        const dias = {};
        data.list.forEach(item => {
            const dataItem = new Date(item.dt * 1000);
            const dia = dataItem.toLocaleDateString("pt-BR", { weekday: "short" });
            const icon = item.weather[0].icon;
            const hoje = new Date().toLocaleDateString("pt-BR", { weekday: "short" });
            
            if (dia === hoje) return; 

            if (!dias[dia]) dias[dia] = { min: item.main.temp_min, max: item.main.temp_max, icon };
            else {
                dias[dia].min = Math.min(dias[dia].min, item.main.temp_min);
                dias[dia].max = Math.max(dias[dia].max, item.main.temp_max);
            }
        });

        const forecastDiv = document.getElementById(`weekly-forecast-${prefix}`);
        if(!forecastDiv) return;
        forecastDiv.innerHTML = "";

        Object.keys(dias).slice(0, 6).forEach(dia => {
            const div = document.createElement("div");
            div.classList.add("day");
            div.innerHTML = `
                <p>${dia}</p>
                <img src="https://openweathermap.org/img/wn/${dias[dia].icon}.png" alt="Ícone de clima">
                <p class="temp-min-max">${Math.round(dias[dia].min)}°C / ${Math.round(dias[dia].max)}°C</p>
            `;
            forecastDiv.appendChild(div);
        });
    } catch (error) {
        console.error("Erro ao buscar previsão:", error);
    }
}

function handleGeolocation() {
    const inputAtual = document.getElementById("city_name_atual");
    
    if (!navigator.geolocation) {
        showAlert("Seu navegador não suporta geolocalização.");
        return;
    }
    
    inputAtual.readOnly = false; 
    
    const originalPlaceholder = inputAtual.placeholder;
    inputAtual.placeholder = "Buscando localização, aguarde...";
    inputAtual.value = ""; 
    
    const weatherContentAtual = document.querySelector(".weather-content-atual");
    if (weatherContentAtual) weatherContentAtual.classList.add('hidden');

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;
            
            buscarClima(`${lat},${lon}`, "atual", true); 
        },
        (error) => {
            inputAtual.placeholder = originalPlaceholder;
            
            let message = "Permissão de geolocalização negada. Digite a cidade manualmente.";
            if (error.code === error.POSITION_UNAVAILABLE) {
                message = "Localização indisponível. Digite a cidade manualmente.";
            } else if (error.code === error.TIMEOUT) {
                message = "Tempo esgotado. Digite a cidade manualmente.";
            }
            showAlert(message);
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
    );
}

function handleSearchAtual(e) {
    e.preventDefault();
    const inputAtual = document.getElementById("city_name_atual");
    const cidade = inputAtual?.value.trim();

    if (cidade) {
        const weatherContentAtual = document.querySelector(".weather-content-atual");
        if (weatherContentAtual) weatherContentAtual.classList.add('hidden');
        
        buscarClima(cidade, "atual");
    } else {
        showAlert("Digite o nome da cidade atual.");
    }
}

function handleInitialClickAtual() {
    hideInitialPanel();

    const weatherDestino = document.getElementById("weather-destino");
    if (weatherDestino) weatherDestino.classList.add("show");
    
    const weatherContentDestino = document.querySelector("#weather-destino .weather-content");
    if (weatherContentDestino) weatherContentDestino.classList.add('hidden'); 

    handleGeolocation(); 
}

function handleInitialClickDestino() {
    hideInitialPanel();
    
    const weatherDestino = document.getElementById("weather-destino");
    if (weatherDestino) weatherDestino.classList.add("show"); 

    const weatherContentDestino = document.querySelector("#weather-destino .weather-content");
    if (weatherContentDestino) weatherContentDestino.classList.add('hidden'); 

    document.getElementById("city_name_destino")?.focus();
}

function handleSearchDestino(e) {
    e.preventDefault();
    const cidade = document.getElementById("city_name_destino")?.value.trim();
    if (cidade) {
        const weatherContentDestino = document.querySelector("#weather-destino .weather-content");
        if (weatherContentDestino) weatherContentDestino.classList.add('hidden');
        
        buscarClima(cidade, "destino"); 
    } else {
        showAlert("Digite o nome da cidade de destino.");
    }
}

document.addEventListener("DOMContentLoaded", () => {
    
    // 1. PREPARAÇÃO INICIAL
    const comparisonContainer = document.querySelector(".comparison-container");
    
    if(comparisonContainer) comparisonContainer.classList.add('hidden');

    const weatherContentDestino = document.querySelector("#weather-destino .weather-content");
    if (weatherContentDestino) weatherContentDestino.classList.add('hidden'); 
    
    const weatherContentAtual = document.querySelector(".weather-content-atual");
    if (weatherContentAtual) weatherContentAtual.classList.add('hidden'); 


    // 2. EVENTOS DOS BOTÕES INICIAIS
    document.getElementById("btn-atual")?.addEventListener("click", handleInitialClickAtual);

    document.getElementById("btn-destino")?.addEventListener("click", handleInitialClickDestino);


    // 3. EVENTOS DE BUSCA APÓS ABERTURA DO PAINEL
    
    document.getElementById("search-destino")?.addEventListener("submit", handleSearchDestino);
    
    document.getElementById("search-atual")?.addEventListener("submit", handleSearchAtual);
    
    document.getElementById("btn-geolocalizacao")?.addEventListener("click", handleGeolocation);
});