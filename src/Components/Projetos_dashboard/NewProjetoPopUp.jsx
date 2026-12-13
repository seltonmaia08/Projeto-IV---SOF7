import { Copy, Check } from 'lucide-react-native';
import { useState, useEffect } from 'react';
import { Text, View, StyleSheet, TextInput, Modal, TouchableOpacity, ActivityIndicator } from 'react-native'; 
// ActivityIndicator renderiza uma rodinha de carregamento
import { BlurView } from "expo-blur";
import * as Clipboard from 'expo-clipboard'; // todos as exportações do módulo expo-clipboard
// são armazenadas no objeto "Clipboard".

import GetInGreen_button from './GetInGreen_button';
import GetOut_button from './GetOut_button';
import CustomText from '../Text/CustomText';
import AlertaGeral from '../Alerta/AlertaGeral';

// import de back-end para vincular o usuário ao projeto criado
import { projectService, projectMemberService } from '../../Services/api';
// import de contexto para autenticação, que entrega os dados do usuário logado;
import { useAuth } from '../../Context/AuthContext';


const NewProjetoPopUp = ({ visivel, aoFechar, aoCriarProjeto }) => {

    const { user } = useAuth(); // variável user retirada do contexto de autenticação para saber quem é o usuário logado
    const [projectName, setProjectName] = useState(); // variáveis de alteração visível
    const [producer, setProducer] = useState();
    const [codRandom, setCodRandom] = useState();   // o código deve ser alterado sempre que o popUp se abrir
    const [copiado, setCopiado] = useState(false);  // serve para trocar o ícone dentro do botão de copiar código
    const [loading, setLoading] = useState(false);  // trocar o botão de criar por uma interface de loading
    // evita cliques repetidos e a criação de mais de um projeto

    useEffect(
        () => {
            if (visivel) { // toda vez que o modal abrir
                setCodRandom(gerarAleatório()); // troca o código aleatório
                setCopiado(false); // copiado vira false caso a pessoa não espere
                // o tempo de redefinição da variável ao copiar e feche o modal;
            }
        }, [visivel]
    );

    const gerarAleatório = () => {
        const caracteres = "ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890"; // string de caracteres
        let resultado = ""; // variável que é retornada pela função
        for (let i = 0; i < 8; i++) { // 8 sorteios de caracteres da string
            resultado += caracteres.charAt(Math.floor(Math.random() * caracteres.length));
            // charAt retorna a string na posição x
            // Math.floor arredonda para baixo (4.8 fica 4);
            // Math.random gera um número aleatório entre 0 e 1 (com zero incluído e 1 excluído);
            // multiplica-se pelo número de caracteres da string para que resulte num número entre 0 e 35
            // (pois são 36 caracteres no total, e a posição começa em zero)
        }
        return resultado;
    };

    const copiarParaClipboard = async () => { // assíncrona por causa da função de escrita
        if (codRandom) { // se houver código
            await Clipboard.setStringAsync(codRandom); // retorno de promessa (pois escrever na área de transferência é assíncrono),
            // copia o código para a área de transferência do dispositivo
            setCopiado(true); // copiado vira true, altera o ícone lá em baixo
            setTimeout(() => { setCopiado(false); }, 2000); // copiado vira false depois de 2s, altera o ícone lá em baixo
        }
    };

    const handleCriar = async () => { // chamadas ao backend são assíncronas
        if (!projectName || !producer) return; // se não houver nome de projeto ou produtora, retorne

        try { 
            setLoading(true); // estado de carregando fica ativo;
            
            const novoProjeto = await projectService.create({ // criação de um projeto no backend, passando as variáveis
                projectName: projectName, // nome do projeto
                producer: producer, // nome da produtora
                linkInvitation: codRandom, // código para acesso ao projeto
                idUser: user?.id // verificação e incorporação do ID do usuário atual
            });

            
            if (novoProjeto?.idProject && user?.id) { // se o projeto foi criado e existe um idProject e um user.id
                try { // tente registrar na tabela de membros um projeto relacionando id com cargo do usuário
                    await projectMemberService.create({
                        idProject: novoProjeto.idProject,
                        idUser: user.id,
                        cargo: "Proprietário"
                    });
                } catch (memberErr) { // se der erro, retorne um aviso
                    console.warn('Aviso ao registrar criador em ProjectMember:', memberErr);
                }
            }

            aoCriarProjeto(novoProjeto); // passo o projeto por props para que, no dashboard, acione
            // a função de adicionarProjeto, que atualiza a aplicação e sincroniza ela com o banco de dados

        } catch (error) { // se der erro, escreva no terminal
            console.error('Erro ao criar projeto:', error);
            AlertaGeral.alert('Erro', 'Não foi possível criar o projeto. Tente novamente.');
            // alerta visual para o usuário
        } finally { // execução feita sempre, dando certo ou dando errado, para setar a variável loading para false
            setLoading(false);
        }

        handleCancelar(); // fechar o pop up limpando os inputs. Fecha o modal mesmo se houver algum erro.
    };

    const handleCancelar = () => {
        setProjectName(""); // apaga o nome digitado
        setProducer(""); // apaga o produtor digitado
        aoFechar(); // executa ao fechar, que seta a variável como false por fora e fecha o modal
    };

    return (
        <Modal
            visible={visivel}
            transparent={true}
            animationType='fade'
            onRequestClose={handleCancelar}
        >
            <BlurView style={styles.overlay} intensity={40} tint='dark'> {/*tint dark = tonalidade do efeito*/}
                <View style={styles.popUp}>
                    <CustomText style={styles.criar}>Criar Projeto</CustomText>

                    <View style={styles.dados}>
                        <View style={styles.campo}>
                            <CustomText style={styles.labels}>Nome: </CustomText>
                            <TextInput
                                value={projectName}
                                onChangeText={setProjectName}
                                placeholderTextColor={'#5F5F5F'}
                                style={styles.inputs} />
                        </View>
                        <View style={styles.campo}>
                            <CustomText style={styles.labels}>Produtora: </CustomText>
                            <TextInput
                                value={producer}
                                onChangeText={setProducer}
                                placeholderTextColor={'#5F5F5F'}
                                style={styles.inputs} />
                        </View>
                    </View>

                    <View style={styles.areaLink}>
                        <Text style={styles.linkAviso}>Copie o código abaixo e envie para os seus colaboradores de projeto!</Text>

                        <View style={styles.copiarCodigo}>
                            <CustomText style={styles.codigo}>{(codRandom)}</CustomText>

                            <TouchableOpacity activeOpacity={0.5} onPress={copiarParaClipboard}>
                                {
                                    copiado ? (<Check style={{ color: "#4CAF50" }} />) : (<Copy style={{ color: "#DAD0B7" }} />)
                                }
                            </TouchableOpacity>
                        </View>
                    </View>

                    <View style={styles.botoes}>
                        <TouchableOpacity activeOpacity={0.5} onPress={handleCancelar}>
                            <GetOut_button acao="CANCELAR" />
                        </TouchableOpacity>

                        <TouchableOpacity activeOpacity={0.5} onPress={handleCriar} disabled={loading}>
                            {loading ? ( // se for true, desabilita o touchable e faz aparecer a rodinha de loading
                                <View style={styles.loadingContainer}>
                                    <ActivityIndicator size="small" color="#DAD0B7" />
                                </View>
                            ) : ( // se for false, pode criar
                                <GetInGreen_button acao="CRIAR" />
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </BlurView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: "rgba(0, 0, 0, 0.6)",
        justifyContent: "center",
        alignItems: "center"
    },
    popUp: {
        width: 312,
        backgroundColor: "#313131",
        borderRadius: 15,
        padding: 20,
        gap: 40
    },
    criar: { fontWeight: "bold", fontSize: 18, color: "#DAD0B7" },
    dados: { gap: 10 },
    campo: { flexDirection: "row", gap: 10, justifyContent: 'flex-end', alignItems: 'center' },
    labels: { fontSize: 16, color: "#DAD0B7" },
    inputs: {
        flex: 1,
        fontSize: 16,
        color: "#DAD0B7",
        borderBottomColor: "#F68E49",
        borderBottomWidth: 1,
        outlineStyle: "none"
    },
    areaLink: { alignSelf: "center", gap: 15 },
    linkAviso: { fontSize: 12, color: "#DAD0B7", letterSpacing: 1.15, textAlign: "center" },
    copiarCodigo: { flexDirection: "row", gap: 10, alignSelf: "center" },
    codigo: {
        fontSize: 12,
        color: "#F68E49",
        letterSpacing: 1.15,
        textAlign: "center",
        fontWeight: "bold",
        paddingBottom: 5,
        borderBottomColor: "#F68E49",
        borderBottomWidth: 1,
        alignSelf: "center"
    },
    botoes: { flexDirection: "row", justifyContent: "space-between" },
    loadingContainer: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        backgroundColor: "#1B8F65",
        borderRadius: 15,
        alignItems: "center",
        justifyContent: "center",
        minWidth: 70,
    }
});

export default NewProjetoPopUp;
